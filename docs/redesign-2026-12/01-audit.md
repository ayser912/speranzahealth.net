# Speranza Health redesign — Phase 0 audit (1 Dec 2026)

Branch: `redesign-2026-12` (created from `main` at `0ee9cf1`). Nothing on this branch is published:
GitHub Pages deploys only from `main` (`.github/workflows/deploy.yml`).

## 1. Architecture

| Part | Technology | Where | Hosting |
| --- | --- | --- | --- |
| Public website | Astro 7 static site, `trailingSlash: always`, directory build, inlined CSS, almost no JS | repo root | GitHub Pages (push to `main`) |
| Private case gallery, consultation booking API, course-portal accounts API | Node app (single function `api/app.js`) + `lib/*` | `gallery/` | Vercel project `speranza-cases` → cases.speranzahealth.net |
| Fonts | Self-hosted IBM Plex Sans Arabic 400/600/700 + Inter variable (`public/fonts/`) | | |
| Build integrations | bidi fix for «CWS®», host redirects (`_redirects`, `vercel.json`), search index, references export | `src/lib/*-integration.mjs` | |
| Checks | `npm test` = build + `check-links.mjs` + `check-schema.mjs` (links, anchors, JSON-LD, one H1, heading order, unique titles, canonical, hreflang, sitemap, lang/dir) | `scripts/` | CI runs the same checks before deploy |

No framework migration, backend or database is needed for the redesign. Everything below is CSS, Astro
components and small inline scripts.

## 2. Route inventory (101 HTML routes in `dist/`)

Saved before any change; the same list is compared after the redesign (no URL may disappear).

- **Home:** `/` (→ `/ar/`), `/ar/`, `/en/`
- **Patients & families (indexable):** `wound-care/` (hub), `chronic-wound-care-jordan/`, `pressure-injury-care/`,
  `diabetic-foot-wounds/`, `surgical-wound-care/`, `negative-pressure-wound-therapy/`, `advanced-wound-dressings/`,
  `healing-journeys/`, `wound-care-videos/`, `remote-consultation/`, `contact/`, `about-aissar-shawaqfeh/`,
  `privacy-and-disclaimer/`, 20 articles under `articles/<slug>/` — each in `/ar/` and `/en/`
- **Healthcare professionals:** `wound-care-education/` (catalogue), `course-portal/` (noindex, sign-in app),
  `professional-wound-care-videos/`, `abwm-exam-preparation/`, `wound-care-community/`, `wound-report-tool/`
- **Hidden (built, noindex, never linked):** `wound-care-shop/`, `payment-delivery-exchange/`, `wound-care-courses/`
- **Utility:** `search/` (noindex), `consultation-room/` (noindex), `404`
- **Redirects (HTML fallbacks + `_redirects` + `vercel.json`):** `/about/`, `/contact/`, `/{lang}/about/`,
  `/{lang}/about-ayser-shawaqfeh/`, `/{lang}/about-aysar-shawaqfeh/`, `/{lang}/articles/`,
  `/{lang}/articles/choosing-wound-dressings/`
- **Data/text endpoints:** `sitemap.xml`, `robots.txt`, `llms.txt`, `{lang}/search-index.json`,
  `consult/providers.json`, `portal/courses.json`, `references-export.html` (local only)

## 3. Feature inventory

| Feature | Files | Notes to preserve |
| --- | --- | --- |
| Header: logo, language circle, consultation button, Menu → side drawer with search | `Header.astro`, `SiteSearch.astro`, `search-client.ts` | One row; consultation never inside the menu; search box at top of drawer |
| Footer | `Footer.astro`, `ContactIcons.astro` | Contact icons; only public email support@ |
| Clinical template (author box, dates, educational note, TOC, warnings, FAQ, related, disclosure) | `TopicPage.astro`, `ClinicalBody.astro`, `AuthorBox.astro`, `Disclosure.astro` | Data in `src/content/pages/*.ts`, `src/content/articles/*.ts` |
| References | `src/content/refs.ts` + `refs` in every content file | Hidden since 11 Nov; **Aissar 1 Dec: show them again on articles and guides** |
| Wound report tool | `wound-report-tool.astro` | Area, % change, tissue %, exudate, infection, pain, plan, image, print/PDF, copy, reset — all in the browser, nothing sent |
| Dressings guide + finder (filter chips by tag) | `advanced-wound-dressings.astro`, `src/content/dressings.ts`, `DressingArt.astro` | Tags are the only selection logic; no clinical rules beyond them |
| Remote consultation: profiles, providers, hours, booking, room | `remote-consultation.astro`, `consultation-room.astro`, `consult-client.ts`, `gallery/lib/consult*.js` | Live; falls back to WhatsApp if server not configured |
| Course portal (sign-in, sign-up, reset, dashboard, free-course viewer + progress, enrolment requests, account deletion) | `course-portal.astro`, `portal-client.ts`, `src/content/portal.ts`, `gallery/lib/portal*.js` | English-only course content; no prices; HttpOnly session on cases subdomain |
| Education catalogue (free vs paid sections) | `wound-care-education.astro`, `AdvancedCourseCard.astro` | mint = free, gold = paid |
| Videos (patients / professionals) | `VideoLibrary.astro`, `VideoSection.astro`, `src/content/videos.ts` | Click-to-load players |
| ABWM preparation + announcement | `abwm-exam-preparation.astro`, `AbwmPromo.astro` | Never imply ABWM affiliation or guaranteed pass |
| Community | `wound-care-community.astro` | Terms are a draft |
| Healing journeys (public) | `healing-journeys.astro` | Example photos behind the «عرض الصور» veil |
| Private gallery | `gallery/` | See §5 |
| Contact form | `contact.astro` | Stores nothing; opens WhatsApp / email with a prefilled message |
| Analytics | `Analytics.astro` | GA4 only after consent; events listed in README |
| Search | `search-integration.mjs` | Built from final HTML |

## 4. SEO baseline

- Canonical + reciprocal hreflang (`ar`, `en`, `x-default` → ar) on every page from `BaseLayout.astro`.
- JSON-LD only through `pageGraph()` in `src/lib/schema.ts` (Person, ProfilePage, BreadcrumbList, Article, FAQ, VideoObject). No Physician/LocalBusiness/Organization.
- `sitemap.xml` from the registry (`isIndexable`), `robots.txt`, `llms.txt`, IndexNow ping after deploy, GSC verification tag via env.
- Baseline sitemap copied before changes; compared after.

## 5. Private gallery — security verification (read from code, 1 Dec 2026)

| Requirement | Enforced where | Status |
| --- | --- | --- |
| Personal access link `/a/<id>` + 5-digit code | `gallery/lib/auth.js` (`newCode`, salted hash only) | ✔ server-side |
| 7-day default expiry (max 30) | `grantStatus()` checks `expiresAt` on every request | ✔ server-side |
| 5 wrong codes lock the grant | `MAX_CODE_ATTEMPTS = 5` | ✔ |
| Viewer-specific watermark | `api/app.js` media route re-renders every image with `REF <grant ref>` + time via `watermarked()` | ✔ server-side, per request, `no-store` |
| Media only after a session check | `/m/`, `/v/`, `/c/` return 401 without viewer or admin session | ✔ |
| Consent before publishing | Admin publish refused until both consent boxes + date | ✔ |
| No indexing | `X-Robots-Tag: noindex, nofollow, noarchive, noimageindex` in `vercel.json` and every response, `robots.txt` | ✔ |
| Framing / CSP | `frame-ancestors 'none'`, strict CSP | ✔ |

Redesign scope for the gallery is visual only (`gallery/public/static/app.css` tokens); no change to auth, media or routes.

## 6. Locked decisions that the redesign must keep (from `CLAUDE.md`)

Names, titles and «never nurse / physician» wording; no superlatives, invented credentials, testimonials, statistics,
partnerships or prices; global Arabic platform (not Jordanian); public pages never name storage providers;
support@ is the only public email; courses English only; consultation button separate from the menu; search in the drawer.

### Decisions changed by Aissar for this redesign (1 Dec 2026)

| Topic | Before | Now |
| --- | --- | --- |
| Homepage | Slim: ticker + 2 announcements + videos | Full editorial homepage (hero, two audience paths, specialties, founder, how it works, team, articles, healing journeys, academy, contact) keeping the consultation and ABWM announcements and the videos |
| Motion | Circular ripple page transitions, button ripples, floating logo, non-stop ticker, drifting mist | Calm motion: short fade/rise, still logo, no ticker, subtle cross-fade between pages, sticky compact header, reading progress, back-to-top |
| References | Hidden on the site | Shown (collapsible) at the end of guides and articles |
| Footer | Logo + name, three pop-up menus, icons | Full footer with visible link columns, short description, contact icons, disclaimer |
| Palette | Teal #0a5c47 / gold #c9a35f / mint | Forest #174B3A, Deep #10372D, Gold #C4A15A, Ivory #F8F7F2, Sage #E8EEE8, Charcoal #292F2C, White |

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| Breaking URLs / SEO | No slug changes; compare route list and sitemap before/after; `npm test` |
| Breaking tools (report, finder, booking, portal) | Keep their scripts and data attributes; only change markup classes/CSS around them; test in the browser |
| Gold text contrast | Gold #C4A15A is decorative only; text uses a darker gold ink (≥ 4.5:1) |
| Global CSS (70 KB) touches every page | Change tokens first so every page inherits the palette, then restyle components |
| Gallery deploys from `main` on Vercel | Gallery CSS changes ship only after merge to `main` with Aissar's approval |
| Performance | No new dependencies; Playfair Display not added (Latin-only, extra font request); keep self-hosted fonts |

## 8. Implementation plan

1. **Design system** — tokens (palette, type scale, spacing, radii, shadows), buttons, forms, header (sticky + compact), drawer, full footer, calm motion, reading progress, back-to-top.
2. **Main website** — new editorial homepage; clinical template upgrade (article header, TOC, references, related); restyle hubs and info pages through shared classes.
3. **Medical tools** — wound report tool (grouped steps, validation, privacy statement, print); dressings finder as a guided step interface on the existing tags.
4. **Academy** — academy sub-navigation across professional pages; restyle catalogue and portal with the new tokens; no new course logic.
5. **Healing journeys** — public page restyle; gallery stylesheet tokens.
6. **QA** — `npm test`, route/sitemap diff, browser checks AR/EN, 390px and desktop, screenshots, report.
