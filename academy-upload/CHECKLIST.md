# Peaceful Academy A1-A8 video upload checklist

Prepared for Frederick Montgomery. Data checked December 29, 2026 (CT).
This is the free pilot: narrated slides plus free, local Kokoro text-to-speech, stored in the private Supabase bucket `peaceful-videos`. Later batches can go to Cloudflare R2 after R2 serving is decided. This script does not write to R2.

## Start here

- [ ] Playback prerequisites below are fixed and deployed. (Player and browser policy deployed; storage policy awaits Frederick.)
- [ ] All rendered videos have been watched and approved.
- [ ] Dry run passes.
- [ ] One real lesson is uploaded and checked before uploading the rest.

As of this check, `public.training_video_lessons` had **558** lessons, all with `published_url = NULL` and `status = 'render_ready'`. A1-A8 is **32 lessons**, four per course. Their target durations total 5,760 seconds (96 minutes). The bucket was private and empty. No placeholder videos should ever be uploaded or published.

| Column / setting | Meaning |
| --- | --- |
| `training_video_lessons.id` | Lesson UUID. |
| `training_video_lessons.lesson_key` | Unique slug, for example `A1-overview`. There is no separate `slug` column. |
| `training_video_lessons.course_key` | `A1` through `A8`. A9 and later courses are excluded. `module_key` matches the course for these lessons. |
| `training_video_lessons.published_url` | Text URL. The uploader sets this and updates `updated_at` only after a successful upload. |
| `training_video_lessons.status` | `render_ready` is a status value, not a separate column. Allowed values: `draft`, `render_ready`, `rendering`, `published`, `blocked`. The uploader leaves status unchanged because the current players use `published_url` to show an MP4. |
| `peaceful-videos` bucket | Private, 524,288,000-byte (500 MiB) bucket limit. Accepts `video/mp4`, `video/quicktime`, `video/webm`, and `video/mpeg`. |
| `video_library` | Separate owner/admin library using `object_path`. The uploader does not insert rows here. |

## 0. Fix private playback before publishing

Updated December 29, 2026 (CT). The player and browser-policy fixes are deployed. **The storage policy is still waiting for Frederick's approval and has not been applied.** Keep the `peaceful-videos` bucket private.

1. **Done: signed playback.** [Video Studio](https://academy.peacefulmotors.com/video-studio), source [`supabase/functions/video-studio/index.ts`](../supabase/functions/video-studio/index.ts), is deployed as Supabase Edge Function version 12. When `training_video_lessons.published_url` refers to a file in `peaceful-videos`, the player uses the signed-in user's browser session to call `sb.storage.from('peaceful-videos').createSignedUrl(objectPath, 3600)`. The signed link expires after one hour and is renewed whenever the lesson is opened. Other URLs retain their existing behavior. If signing fails, the player shows the interactive lesson. Lessons without `published_url` retain the existing `video_library` fallback. The function's `verify_jwt` setting remains `false`, as before, because the function serves a public sign-in page; Supabase database and storage policies still enforce the signed-in user's access.
2. **Done: browser media policy.** [`everyone-app/worker.js`](../everyone-app/worker.js) now adds only `https://xsqjskbcmsjzkumbsrti.supabase.co` to `media-src` in `APP_HTML_CSP`. Cloudflare Worker `peaceful-os-app-router` deployment: `715f04c9-4100-4a66-875b-ca381b2c45ce`. The live Video Studio returns:
   `media-src 'self' data: blob: https://*.r2.dev https://xsqjskbcmsjzkumbsrti.supabase.co`.
   All other CSP directives are unchanged. A separate existing Cloudflare zone rule, **Peaceful application HTML headers**, overrides headers only on root pages such as `https://academy.peacefulmotors.com/`. That root page links to Video Studio and does not play lesson videos itself, so the rule was left unchanged.
3. **Pending owner approval: storage read policy.** [`supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql`](../supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql) grants authenticated users read-only access to objects under `peaceful-videos/ase/` only when a `public.staff` row has `user_id = auth.uid()`. This is the same staff check used by `training_video_lessons`. It grants no upload, update, or delete permissions and leaves existing policies unchanged.

The uploader stores this stable private reference in `published_url`:

`https://xsqjskbcmsjzkumbsrti.supabase.co/storage/v1/object/authenticated/peaceful-videos/ase/A1/A1-overview.mp4`

This reference contains no secret and does not expire. Video Studio converts it into a fresh signed URL for playback.

Video Library still lists only rows in `video_library` for the signed-in owner/admin's shop and signs `video_library.object_path`. These lesson uploads are played in Video Studio and do not automatically appear in Video Library.

The uploader checks the live Video Studio for signed-playback support and the media policy. Those live checks now pass, but actual playback still requires the storage policy and a real rendered video.

### Remaining owner steps

1. **Apply the policy.** Frederick reviews the [storage migration](https://github.com/PeacefulMotors/Peeaceful-os-and-website/blob/main/supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql) and copies its full contents. Open the [Supabase SQL Editor](https://supabase.com/dashboard/project/xsqjskbcmsjzkumbsrti/sql/new), paste the SQL, and click **Run** once. This applies the policy. Running it again does not create a duplicate. Confirm that **Storage > peaceful-videos > Policies** lists `staff read ase lesson videos` as a SELECT policy, and leave the bucket private.
2. **Render the videos** for free using section 1, watch and approve them, and name them using section 2. Do not upload placeholder videos.
3. **Paste the service-role key** yourself into your own terminal using section 3. No Cloudflare or GitHub secret is required for playback.
4. **Run the uploader with `--dry-run` first, then `--commit`** after the dry run passes:

   ```bash
   node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --dry-run
   node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --commit
   ```

   Preferably start with one approved lesson, as described in section 5, and verify playback as an owner and as a staff learner using section 6 before uploading the rest.

### Manual redeployment

- **Router:** compare the live Cloudflare router with `everyone-app/worker.js`, then upload that file as the `worker.js` module to `peaceful-os-app-router`. Preserve compatibility date `2024-09-23`, routes, and bindings. The repository's `everyone-app/wrangler.jsonc` contains a different compatibility date and does not list every existing route, so do not use a plain Wrangler deploy without reviewing that configuration. See the [root README](../README.md).
- **Video Studio:** compare the deployed function with `supabase/functions/video-studio/index.ts`. Deploy that single file as `index.ts` to Supabase Edge Function `video-studio` through the Supabase connector's deploy tool or the dashboard. Preserve the existing `verify_jwt = false` setting (with the Supabase CLI, add `--no-verify-jwt`). Then check [Video Studio](https://academy.peacefulmotors.com/video-studio).

## 1. Render the videos for free

- [ ] Install free Node.js 20 or newer and FFmpeg (includes `ffprobe`).
- [ ] Keep rendered media outside the Git repository: `mkdir -p "$HOME/academy-renders"`.
- [ ] In Supabase Table Editor, open `public.training_video_lessons` and filter `course_key` to A1-A8.
- [ ] For each lesson, review `narration_script`, `scene_plan`, `objectives`, `safety_gate`, and `legal_label`.
- [ ] Make slides in LibreOffice or another free tool. Include the safety instructions, the Peaceful Motors training notice, and captions or on-screen text matching the narration.
- [ ] Generate narration locally with [Kokoro TTS](https://github.com/hexgrad/kokoro) and save a WAV file.
- [ ] Combine the approved slides into a video. The length should follow the actual narration. The current A1-A8 narration texts are only about 500-660 characters each, so read the finished render to decide whether more narration is needed; the 96-minute figure is the sum of target durations.

For a single approved slide image and the matching narration, a simple starting render is:

```bash
ffmpeg -n -loop 1 -framerate 2 -i "$HOME/academy-work/A1-overview.png" \
  -i "$HOME/academy-work/A1-overview.wav" \
  -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p" \
  -r 24 -c:v libx264 -tune stillimage -crf 28 -preset medium \
  -c:a aac -b:a 96k -shortest -movflags +faststart \
  "$HOME/academy-renders/A1-overview.mp4"
```

For multiple slides, export the completed slide sequence from your free editor, or join separately rendered scenes with FFmpeg before giving the final lesson its upload name.

- [ ] Watch each finished MP4 from start to finish. Check picture, audio sync, pronunciation, captions, safety content, and that the video matches the lesson.
- [ ] Do not render or upload blank, test, or placeholder videos for publication.

## 2. Name files and check sizes

Use exactly one file per lesson:

- Preferred: `<lesson_key>.mp4`, for example `A1-overview.mp4`.
- Alternative: `<id>.mp4`, using the UUID from the table below.
- The script uploads to `peaceful-videos/ase/<A1-A8>/<lesson_key>.mp4`.
- Put files directly in one folder, or split them into matching `A1` through `A8` subfolders. Move other files out of the upload folder.
- A partial batch is allowed. Start with one reviewed lesson in a separate folder, for example `$HOME/academy-first`.

Keep every file **well under the 500 MB bucket limit**. The Supabase **Free plan has a lower global limit of 50 MB per file**, so this script rejects any file of 50,000,000 bytes or larger. Aim for about 10-20 MB per three-minute lesson. At a combined 0.8 Mbps, 96 minutes is about 576 MB. See [Supabase file limits](https://supabase.com/docs/guides/storage/uploads/file-limits).

The Free plan includes 1 GB of file storage. Check total project usage in Supabase Storage before uploading, especially if other files have been added. Downloads for playback, and reruns that compare existing stored videos, use the free bandwidth allowance.

```bash
ls -lh "$HOME/academy-renders"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name \
  -of default=noprint_wrappers=1 "$HOME/academy-renders/A1-overview.mp4"
```

Compress an oversized file if needed, saving to a new file and replacing the upload copy only after checking it:

```bash
ffmpeg -n -i input.mp4 -c:v libx264 -b:v 600k -maxrate 800k -bufsize 1200k \
  -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart output.mp4
```

## 3. Set the key in your own terminal

Frederick does this himself. Never commit, email, paste into chat, or save this key in the repository.

1. Open the [Supabase API Keys page for this project](https://supabase.com/dashboard/project/xsqjskbcmsjzkumbsrti/settings/api-keys). In the dashboard this is **Project Settings > API Keys**.
2. Copy the legacy **service_role** key from the legacy API keys tab, or copy an existing **secret key** (`sb_secret_...`) from the Publishable and secret API keys tab. Either can be placed in `SUPABASE_SERVICE_ROLE_KEY`. Do not use the anon or publishable key; those cannot perform this upload.
3. Open a macOS or Linux terminal, clone or update the repository, and enter the following. The `bash` command opens a Bash session, including on Macs that normally use zsh:

```bash
git clone https://github.com/PeacefulMotors/Peeaceful-os-and-website.git
cd Peeaceful-os-and-website
export SUPABASE_URL='https://xsqjskbcmsjzkumbsrti.supabase.co'
bash
read -r -s -p 'Paste Supabase service-role or secret key: ' SUPABASE_SERVICE_ROLE_KEY
printf '\n'
export SUPABASE_SERVICE_ROLE_KEY
```

The pasted key is hidden and is not saved in shell history. Run the remaining upload commands in this same Bash session. The script reads credentials only from these environment variables and does not print them.

On Windows PowerShell, use:

```powershell
$env:SUPABASE_URL = 'https://xsqjskbcmsjzkumbsrti.supabase.co'
$secure = Read-Host 'Paste Supabase service-role or secret key' -AsSecureString
$env:SUPABASE_SERVICE_ROLE_KEY = [System.Net.NetworkCredential]::new('', $secure).Password
```

The key lasts for the current terminal session. Enter it again in a new session. There is no need to add this key to Cloudflare, GitHub, or the website.

## 4. Dry run

Run from the repository root. Dry run is also the default when no flag is given.

Without credentials, check local files only:

```bash
node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --offline
```

With credentials, check local files, live lesson rows, bucket settings, existing objects, and player readiness:

```bash
node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --dry-run
```

Neither dry run uploads files or changes the database. Fix every reported error before continuing. Reading an already stored video during a dry run is only for comparing it with the local file.

## 5. Commit the upload

Start with one real, approved lesson. Copy that one file into its own folder outside the repository, for example:

```bash
mkdir -p "$HOME/academy-first"
cp -n "$HOME/academy-renders/A1-overview.mp4" "$HOME/academy-first/"
node academy-upload/upload-a1-a8.mjs "$HOME/academy-first" --dry-run
node academy-upload/upload-a1-a8.mjs "$HOME/academy-first" --commit
```

Verify that first lesson using section 6. Then upload the remaining reviewed videos:

```bash
node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --dry-run
node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --commit
```

The script never overwrites or deletes stored videos. If a run stops after uploading but before setting `published_url`, rerun with the same files: it reuses the identical stored object and finishes the database update. Already published identical videos are skipped. If a different file already exists at the destination, the script stops; do not delete anything until Frederick approves.

When finished, clear the terminal credentials:

```bash
unset SUPABASE_SERVICE_ROLE_KEY SUPABASE_URL
```

PowerShell:

```powershell
Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY, Env:SUPABASE_URL
```

## 6. Verify in Video Studio and Video Library

- [ ] In Supabase SQL Editor, run this read-only check:

```sql
select l.course_key, l.lesson_key, l.title, l.status, l.published_url,
       o.name as stored_object, o.metadata->>'size' as bytes,
       o.metadata->>'mimetype' as mime_type,
       b.public as bucket_is_public
from public.training_video_lessons l
left join storage.objects o
  on o.bucket_id = 'peaceful-videos'
 and o.name = 'ase/' || l.course_key || '/' || l.lesson_key || '.mp4'
left join storage.buckets b on b.id = 'peaceful-videos'
where l.course_key in ('A1','A2','A3','A4','A5','A6','A7','A8')
order by l.course_key, l.lesson_key;
```

- [ ] Confirm the storage files under **Storage > peaceful-videos > ase**. The bucket must still be private.
- [ ] Open [Video Studio on A1](https://academy.peacefulmotors.com/video-studio?course=A1), sign in, and play each uploaded lesson. Repeat with `?course=A2` through `?course=A8`. Check as an owner and as a normal staff learner. Unpublished lessons should still show the interactive lesson.
- [ ] Check Video Library. Its current deployed function is `video-library` under **Supabase > Edge Functions > video-library**. It reads a separate table, so the absence of Academy lessons there is expected and does not mean the upload failed.
- [ ] If you also want the videos to appear in Video Library, a separate approved change is needed either to make that page read the Academy lessons, or to add corresponding `video_library` rows. Do not bulk-add all four lessons per course to that table without changing Video Studio: Video Studio's fallback keeps only one library video per course.
- [ ] If a Video Library entry is later linked to the same object, click **Open video** and confirm it opens a signed URL. Avoid deleting library entries casually: its Delete button also deletes the stored object.
- [ ] Open the stored unsigned URL in a private browser window and confirm the private video is not publicly accessible. Do not share signed playback URLs.

## 7. Roll back

Unpublishing sets `published_url` back to `NULL`. Run only the needed statement in Supabase SQL Editor.

One lesson:

```sql
update public.training_video_lessons
set published_url = null, updated_at = now()
where id = '5005af21-29e9-4780-821d-fd7aa0dc4d0c'
  and course_key = 'A1'
  and lesson_key = 'A1-overview'
  and published_url = 'https://xsqjskbcmsjzkumbsrti.supabase.co/storage/v1/object/authenticated/peaceful-videos/ase/A1/A1-overview.mp4'
returning id, lesson_key, published_url;
```

All lessons published by this script:

```sql
update public.training_video_lessons
set published_url = null, updated_at = now()
where course_key in ('A1','A2','A3','A4','A5','A6','A7','A8')
  and published_url = 'https://xsqjskbcmsjzkumbsrti.supabase.co/storage/v1/object/authenticated/peaceful-videos/ase/'
      || course_key || '/' || lesson_key || '.mp4'
returning id, course_key, lesson_key, published_url;
```

Retained files stay private. Video Studio returns to its previous fallback: a matching course video in `video_library`, otherwise the interactive lesson. Previously issued signed URLs can remain usable until they expire, normally within one hour.

To replace a video, roll it back first. The uploader will still refuse to overwrite the retained object. Removing or replacing that object requires Frederick's explicit confirmation and a separate action. To republish an unchanged retained file, rerun the dry run and then `--commit`.

## Local tests

```bash
node --test academy-upload/upload-a1-a8.test.mjs supabase/tests/video-studio-signing.test.mjs
```

Tests use a local synthetic file and a mocked Supabase service. They do not contact Supabase.

## A1-A8 lesson map

| Course | Lesson | Upload filename | Lesson id (alternative filename: `<id>.mp4`) |
| --- | --- | --- | --- |
| A1 | A1 | Engine Repair - Core Concepts | `A1-overview.mp4` | `5005af21-29e9-4780-821d-fd7aa0dc4d0c` |
| A1 | A1 | Engine Repair - Hands-On Procedure | `A1-procedure.mp4` | `ab944c1d-7789-4e5c-ac17-a05bddfab2c0` |
| A1 | A1 | Engine Repair - Diagnostic Strategy | `A1-diagnosis.mp4` | `46e70f2c-e320-47ea-8f2f-8555be9bc15a` |
| A1 | A1 | Engine Repair - Review & Knowledge Check | `A1-review.mp4` | `c48ce151-5454-4eea-861a-e58a6ce6f892` |
| A2 | A2 | Automatic Transmission / Transaxle - Core Concepts | `A2-overview.mp4` | `1557c0c1-5fc9-4eb0-b733-333e8250cafd` |
| A2 | A2 | Automatic Transmission / Transaxle - Hands-On Procedure | `A2-procedure.mp4` | `24be1e2a-003d-4658-a679-5c31e7466b49` |
| A2 | A2 | Automatic Transmission / Transaxle - Diagnostic Strategy | `A2-diagnosis.mp4` | `d89a16ff-49d6-442f-8ecb-6f1f7d538a5e` |
| A2 | A2 | Automatic Transmission / Transaxle - Review & Knowledge Check | `A2-review.mp4` | `dffa4c66-0a3c-4e70-be94-f5690d7dda34` |
| A3 | A3 | Manual Drive Train & Axles - Core Concepts | `A3-overview.mp4` | `f82f29c5-be14-4940-a304-7a06f79c04ce` |
| A3 | A3 | Manual Drive Train & Axles - Hands-On Procedure | `A3-procedure.mp4` | `88b09d0b-d8f8-4572-90d2-32d7a447b6ed` |
| A3 | A3 | Manual Drive Train & Axles - Diagnostic Strategy | `A3-diagnosis.mp4` | `bb017875-a87f-4d11-8395-91a781e801ed` |
| A3 | A3 | Manual Drive Train & Axles - Review & Knowledge Check | `A3-review.mp4` | `966bc18c-03cb-4521-b531-27d37fec3abb` |
| A4 | A4 | Suspension & Steering - Core Concepts | `A4-overview.mp4` | `4ff6c26c-cacc-4a4d-a127-a9199b6913c1` |
| A4 | A4 | Suspension & Steering - Hands-On Procedure | `A4-procedure.mp4` | `93dbcda9-5bb5-4857-8b7e-66eb16392d82` |
| A4 | A4 | Suspension & Steering - Diagnostic Strategy | `A4-diagnosis.mp4` | `93b017ac-bee3-43cf-af92-0404a109e960` |
| A4 | A4 | Suspension & Steering - Review & Knowledge Check | `A4-review.mp4` | `35764552-beb2-45de-9e55-fbddcce6eb40` |
| A5 | A5 | Brakes - Core Concepts | `A5-overview.mp4` | `b42f24f4-2f90-47a3-9e1a-fdceefaccad9` |
| A5 | A5 | Brakes - Hands-On Procedure | `A5-procedure.mp4` | `3f3c3a6c-3e97-46bf-8147-7780bf8aa134` |
| A5 | A5 | Brakes - Diagnostic Strategy | `A5-diagnosis.mp4` | `420bf45f-73fa-4cf9-9176-33935eb9287e` |
| A5 | A5 | Brakes - Review & Knowledge Check | `A5-review.mp4` | `b619c226-05f1-4ede-bbaf-c2e795bdf150` |
| A6 | A6 | Electrical / Electronic Systems - Core Concepts | `A6-overview.mp4` | `0aa99e89-083d-4877-beef-f35e265409ca` |
| A6 | A6 | Electrical / Electronic Systems - Hands-On Procedure | `A6-procedure.mp4` | `2e390670-ffad-41a7-83e6-a589e2fd1fe0` |
| A6 | A6 | Electrical / Electronic Systems - Diagnostic Strategy | `A6-diagnosis.mp4` | `defd6b27-4d15-4583-960c-9e2297e21a5b` |
| A6 | A6 | Electrical / Electronic Systems - Review & Knowledge Check | `A6-review.mp4` | `74e42827-048b-424b-a35e-6fd20ce71fce` |
| A7 | A7 | Heating & Air Conditioning - Core Concepts | `A7-overview.mp4` | `4d7aa5ba-3a48-4966-97e9-cbc8db6f3535` |
| A7 | A7 | Heating & Air Conditioning - Hands-On Procedure | `A7-procedure.mp4` | `02a6f64b-781c-4f53-9cac-3c1e239abbc6` |
| A7 | A7 | Heating & Air Conditioning - Diagnostic Strategy | `A7-diagnosis.mp4` | `fd83d87b-d1a5-41cd-9dae-ef6690ede60b` |
| A7 | A7 | Heating & Air Conditioning - Review & Knowledge Check | `A7-review.mp4` | `50bf03ec-309e-477a-8586-032413f74f11` |
| A8 | A8 | Engine Performance - Core Concepts | `A8-overview.mp4` | `fe465596-e371-42b0-8320-3f560d0a5306` |
| A8 | A8 | Engine Performance - Hands-On Procedure | `A8-procedure.mp4` | `86084850-56ea-4ce6-b7de-6f6eec3d99bd` |
| A8 | A8 | Engine Performance - Diagnostic Strategy | `A8-diagnosis.mp4` | `508eaec2-3e4f-4f6d-8b7f-05db20ef2579` |
| A8 | A8 | Engine Performance - Review & Knowledge Check | `A8-review.mp4` | `4fef47a6-bc89-4827-aee4-b5e33ffcd87f` |
