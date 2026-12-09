# Speranza Health — mobile app (Android + iOS)

The app version of **Education and training** (decided with Aissar on 9 Dec 2026): free courses with progress,
advanced courses with enrolment requests and «My requests», educational videos, ABWM exam preparation, the
wound-care community and the wound report tool. **English only**, store name **Speranza Health**,
bundle id / package `net.speranzahealth.app`.

Built with Expo (SDK 58, React Native, Expo Router). Built and signed in the cloud with EAS, so no Mac is needed for iOS.

## How it fits with the website

| Piece | Where |
| --- | --- |
| Accounts, progress, enrolment requests | The same portal server as the website (`gallery/`, `https://cases.speranzahealth.net/portal/api`). The app sends `X-Speranza-App: 1` and signs in with a **Bearer token** (kept in the phone's Keychain / Keystore), never a cookie. |
| All texts and course data | The website builds `https://speranzahealth.net/portal/app.json` (`src/pages/portal/app.json.ts`) from the same files the pages use: `src/content/portal.ts`, `videos.ts`, `countries.ts`, `report-tool.ts`, `src/content/pro/*.ts`. The app downloads it on start, caches it, and falls back to the copy bundled in `src/content/fallback.json`. **Change the website files, push, and the app picks it up — no new app release needed.** |
| Icons and logo | Copied from `TopicIcon.astro`, `PortalIcon.astro` and `public/brand/` by `npm run sync`. |
| Request-status notifications | When the team changes a request status in `/admin/portal`, the server also sends an Expo push notification (`gallery/lib/push.js`). Tapping it opens «My requests». |
| Password reset | The app sends the reset email; the new password is chosen on the website (the link in the email). |
| Opening sign-ups | The app follows the server: while `PORTAL_OPEN = false` in `gallery/lib/portal.js`, the app shows "sign-up is not available yet" and only allowed accounts can sign in. |

Rules from `website/CLAUDE.md` apply here too: no prices and nothing paid in the app, help by email only
(support@speranzahealth.net), never call Aissar nurse/RN/doctor, ABWM programme is independent, the report tool
sends nothing anywhere (the photo and the PDF stay on the phone).

## Commands (run inside `mobile/`)

```bash
npm install            # first time
npm run sync           # after `npm run build` in the website: refresh icons, logo and the bundled content copy
npm run assets         # regenerate icon / splash / notification icons from public/brand (uses sharp from ../gallery)
npm run typecheck      # TypeScript
npm run doctor         # Expo health checks
npx expo start         # dev server: scan the QR code with Expo Go (iOS) or a development build (Android)
```

### Test locally in the browser (no phone needed)
In the Claude desktop app, start `website-built`, `portal-server-app` and `mobile-web` from `.claude/launch.json`
(work folder). That runs the built site on :4322, a local portal server on :4610 with sign-ups open
(`PORTAL_DEV_OPEN=1`, local data in `gallery/.data-app-test`, never the live server) and the app on :8082.
Local-only test account used during development: `test.app@example.com` / `LocalTest-2026!` (create it again
with the sign-up screen; the local store is not committed).

### Environment variables (optional)
- `EXPO_PUBLIC_PORTAL_API` — portal server (default `https://cases.speranzahealth.net/portal/api`).
- `EXPO_PUBLIC_CONTENT_URL` — content file (default `https://speranzahealth.net/portal/app.json`).

## Building and publishing (EAS)

Aissar signs in himself to every account below; never put passwords or tokens in files.

1. Accounts: Expo (free), **Apple Developer Program** (99 USD/year) and **Google Play Console** (25 USD once).
2. `npx eas-cli@latest login`, then once: `npx eas-cli@latest init` → writes the project id into `app.json`
   (`extra.eas.projectId`). Push notifications need this id.
3. Test build for Android (APK to install directly): `npx eas-cli@latest build -p android --profile preview`.
   Development build (needed to test notifications on Android): `--profile development`.
4. Store builds: `npx eas-cli@latest build -p all --profile production`, then
   `npx eas-cli@latest submit -p ios` / `-p android`.
5. Version: raise `expo.version` in `app.json` for each store release (build numbers increase automatically).

### Store checklist
- Privacy policy URL: https://speranzahealth.net/en/privacy-and-disclaimer/ (should mention the app: account data,
  push-notification token, nothing from the report tool is collected).
- Account deletion: in the app (Account → Delete account) and on the web (sign in at
  https://speranzahealth.net/en/wound-care-education/ → Account → delete). Google Play asks for the web link.
- Data safety / App privacy: name, email, username, profession, country (account); course progress and
  enrolment requests; push token. No tracking, no ads, no payments.
- Review account: Apple and Google need a working demo account. While the portal is closed, the reviewer's
  account must be added to `ALLOWED` in `gallery/lib/portal.js` (or open the portal first).
- Google Play, new personal developer accounts: a closed test with at least 12 testers for 14 days before production.
- Apple guideline 3.1: the app sells nothing and shows no prices; advanced courses are requested and confirmed by
  the team outside the app. Keep it that way (no prices, no payment links, no "buy" wording) to avoid in-app
  purchase requirements.
