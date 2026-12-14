# Healing journeys gallery — cases.speranzahealth.net

A private, access-controlled gallery of consented, de-identified wound-healing journeys for Speranza Health.
It is a separate Vercel project (`speranza-cases`, root directory `gallery/`) that deploys automatically
when files in this folder change on `main`.

## How access works
- In **/admin → رموز الدخول**, create a personal grant for each person. You get:
  - an unguessable link (`/a/<id>`);
  - a 5-digit code, valid for 7 days by default, max 30.
- The code is shown once; only a salted hash is stored. Send link + code by WhatsApp (button on the page).
- **On the viewer's side:**
  - They must accept the terms each time they enter.
  - 5 wrong codes lock that link.
  - Sessions last 30 minutes.
- **Revoking:** "إلغاء" revokes a grant immediately; any open session stops working.
- Every entry, failed code and case view is listed in **سجل الدخول** (last 30 days).

## Protection of images
- **Storage:** a PRIVATE Vercel Blob store (`speranza-cases-private`, fra1). Media are only served by the app after a session check.
- **Watermark:** every image is re-rendered on each request with a tiled watermark: `SPERANZA HEALTH - CONFIDENTIAL` plus the viewer's reference (e.g. `REF SH-X4T22`) and the date/time. Responses are `no-store`.
- **Metadata:** uploaded images are downscaled in the browser and re-encoded on the server, so location, date and device data are removed. **Videos are not cleaned**: export them without location.
- **Viewer deterrents:** images are blurred until pressed and held; the page blurs when it loses focus; right-click, drag and long-press saving are blocked; print shows nothing.
- **What no website can do:** none of this can block a screenshot. The watermark is what makes a leak traceable.
- **Search engines:** `noindex` headers and robots.txt keep everything out of search engines.

## Publishing a case (admin)
1. **الحالات** → create a draft.
2. Add stages: day number, optional wound area in cm², title and note.
3. Upload photos or videos to each stage. Videos can be up to 300 MB.
4. Tick both consent boxes:
   - written consent is on file;
   - the images are de-identified.
5. Enter the consent date (and an internal reference without the patient's name), then **نشر في المعرض**.
   Publishing is refused until the consent fields are complete and at least one image exists.

## Environment variables (Vercel → speranza-cases → Settings → Environment Variables)
| Key | Set by | Purpose |
| --- | --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Vercel (store connection) | Private storage access |
| `SESSION_SECRET` | set at setup | Signs sessions and hashes codes. Changing it logs everyone out and invalidates all codes |
| `ADMIN_PASSWORD` | **Aissar only** | Admin login (10+ characters). 5 wrong tries lock admin login for 15 minutes |

After changing a variable, redeploy (Deployments → ⋯ → Redeploy).

## Remote consultation booking (added 23 Nov 2026)
The same app also serves the booking API for speranzahealth.net/…/remote-consultation/ under `/consult/api/*`
(status, slots, book, booking, join, cancel; CORS only for speranzahealth.net). Admin: **/admin/consults**.
- Providers and hours come from the site (`src/config/consult.ts` → `https://speranzahealth.net/consult/providers.json`, cached 5 min).
- A slot is locked with `data/consult/slots/<provider>/<start>.json`, so it cannot be booked twice.
- Each booking is confirmed at once and the client is emailed (day, date, time, specialist, personal room link, .ics);
  the platform inbox gets a copy with the client's contact and the specialist's own room link.
- Bookings are deleted 30 days after the appointment. Calls are not recorded.

| Key | Set by | Purpose |
| --- | --- | --- |
| `SMTP_USER` | Aissar | Mailbox that sends confirmations, e.g. `aissar@speranzahealth.net` |
| `SMTP_PASS` | **Aissar only** | Its Google **App Password** (Google Account → Security → 2-Step Verification → App passwords) |
| `CONSULT_NOTIFY_EMAIL` | Aissar | Where the team copy of every booking goes, e.g. `aissar@speranzahealth.net` |
| `DAILY_API_KEY` | **Aissar only** | Video room inside the platform (daily.co → Developers → API key) |
| `CONSULT_PROVIDER_EMAILS` | optional | JSON map `{"provider-id":"doctor@…"}` so each doctor also gets their bookings |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `SITE_URL` | optional | Defaults: smtp.gmail.com, 465, "Speranza Health | سبيرانزا هيلث", https://speranzahealth.net |

Online booking appears on the site only when SMTP and Daily are both set **and** a provider has hours.
Local test: `MAIL_TRANSPORT=file` writes emails to `.data/mail/`; `CONSULT_ALLOW_NO_VIDEO=1` skips the video check.

## Course portal for healthcare professionals (added 1 Dec 2026)
The same app serves the accounts API for speranzahealth.net/…/course-portal/ under `/portal/api/*`
(status, me, register, login, logout, forgot, reset, progress, enrol, delete; CORS **with credentials** only for speranzahealth.net).
Admin: **/admin/portal** (بوابة الكورسات).
- Accounts: name, username, email, profession, country. Sign in with email **or** username + password.
  Passwords are stored only as scrypt hashes. Session = HttpOnly cookie `sp` on this host (`Path=/portal`, 30 days).
  5 wrong passwords lock the account for 15 minutes; sign-ups (5/hour) and failures (30/hour) are limited per IP.
  A password reset ends every older session.
- Sign-up: a welcome email with the username and email (never the password), in the sign-up language (needs SMTP).
- Sender: set `MAIL_FROM` (e.g. `"Speranza Health | سبيرانزا هيلث" <info@speranzahealth.net>`) so customers see the platform address,
  not the login mailbox. The address must be a verified Gmail «Send mail as» alias of `SMTP_USER`, otherwise Gmail sends from `SMTP_USER`.
- Forgot password: emails a one-time link valid 60 minutes (needs SMTP). Without SMTP, use «رابط كلمة سر جديدة» in /admin/portal
  (valid 24 hours, shown once) and send it to the person yourself.
- Free courses: the account stores which courses were opened / finished.
- Advanced courses: an enrolment request (course, format, for whom, participants, location, WhatsApp, timing, notes).
  The client and the team get an email (if SMTP is set). Change the status in /admin/portal: new → coordinating → confirmed / cancelled;
  the client is emailed on confirm / cancel. Nothing is paid on the site.
- The course list comes from the site (`src/content/portal.ts` → `https://speranzahealth.net/portal/courses.json`, cached 5 min).
- Users can delete their own account (and its requests) from «حسابي». Admin can delete an account too.
- Storage: `data/portal/users/`, `emails/` (sha256 index), `usernames/`, `requests/`, `ip/`.

| Key | Set by | Purpose |
| --- | --- | --- |
| `PORTAL_NOTIFY_EMAIL` | optional | Where the team copy of each enrolment request goes (default: `CONSULT_NOTIFY_EMAIL`, then the platform email) |

Uses the same `SESSION_SECRET`, `SMTP_*` and `SITE_URL` as above. Local test: `STORE=fs SESSION_SECRET=… SITE_URL=http://localhost:4331 MAIL_TRANSPORT=file node dev-server.mjs`
with the site running as `PUBLIC_PORTAL_API=http://localhost:4600/portal/api npm run dev -- --port 4331`.

## Community chat rooms of the mobile app (added 14 Dec 2026)
`lib/chat.js` (+ `lib/chat-admin.js`, admin page **/admin/chat**). Routes under `/portal/api/`: `chat` (rooms), `chat/<room>` GET (`?before=` / `?after=`) and POST (`text`, `image` base64, `privacy: true` required with a photo), `chat/delete`, `chat/report`, `avatar` (profile photo), `media/a|c/<id>?t=` (signed, 7-day links to profile and chat photos). Deleting an account deletes its messages, chat photos and profile photo.

| Variable | Where from | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | Supabase → Project Settings → API | Chat messages database |
| `SUPABASE_SERVICE_KEY` | Supabase → Project Settings → API keys → secret / service_role (server only, never in the app) | Chat messages database |

Create the table once with `supabase/chat.sql` (Supabase → SQL Editor). Without these two variables the chat keeps its messages in the private Blob store, which is fine for testing only.

## Plan
The Hobby (free) plan is fine while the gallery is "under construction". Upgrade to **Pro** before publishing real
cases, because Hobby is for non-commercial use.

## Local development
```bash
cd gallery && npm install && npm run build
STORE=fs SESSION_SECRET=local-dev-secret-at-least-32-characters ADMIN_PASSWORD=local-test-1234 node dev-server.mjs
# http://localhost:4600 — data is kept in ./.data
ADMIN_PW=local-test-1234 node test/e2e.mjs   # end-to-end check with synthetic images (needs Playwright)
```
