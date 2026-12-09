# Speranza Health — speranzahealth.net

Bilingual (Arabic-first, RTL / English, LTR) static website for **Speranza Health (سبيرانزا هيلث)**, the wound-care platform founded by **Aissar Shawaqfeh (أيسر شواقفه), CWS®** (American Board–certified wound specialist), built with [Astro](https://astro.build). It outputs plain HTML/CSS with almost no JavaScript, so it is fast, cheap to host and easy for Google to read.

## Quick start

Requirements: Node.js 20 or newer. Working with Claude Code? Project rules and context are in `CLAUDE.md`.

```bash
npm install          # once
npm run dev          # local preview at http://localhost:4321/ar/
npm run build        # production build into dist/
npm run preview      # serve the built dist/ locally
npm test             # build + internal link check + SEO/structured-data check
```

## Where to edit things

| What you want to change | File |
| --- | --- |
| Name, titles, phone, WhatsApp, email, social links, credentials, team, videos, feature flags | `src/config/site.ts` (the **only** place for these facts) |
| Page URLs (slugs), navigation order, redirects | `src/lib/routes.ts` |
| Shared interface text (buttons, emergency notice, disclosure) | `src/lib/i18n.ts` |
| Structured data (JSON-LD) | `src/lib/schema.ts` (pages call `pageGraph()`; never write JSON-LD by hand in a page) |
| Page text | `src/pages/[lang]/*.astro` (each file holds the Arabic and English copy side by side) |
| Colours, fonts, spacing | `src/styles/global.css` (tokens at the top) |
| Motion (page transitions, entrances, scroll reveals, hovers) | `src/styles/motion.css` + the small reveal script at the end of `src/layouts/BaseLayout.astro`. All motion switches off for visitors who choose reduced motion, and nothing is hidden without JavaScript. |
| Social sharing images | `public/og/ar.png`, `public/og/en.png` (regenerate with `node scripts/make-og.mjs`) |
| Logo and icons | `public/brand/` (`speranza-logo-horizontal.svg` header, `speranza-logo.svg` stacked, `speranza-mark.svg` symbol), `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192/512.png`. Traced from the logo Aissar supplied on 11 Oct 2026. Paths are set in `site.logo` in `src/config/site.ts`. |
| Homepage (Speranza: meaning, purpose, services incl. remote consultation) | `src/pages/[lang]/index.astro` |
| Remote consultation: specialties, providers (doctors), their hours | `src/config/consult.ts` (page: `src/pages/[lang]/remote-consultation.astro`, room: `consultation-room.astro`, browser code: `src/lib/consult-client.ts`, booking server: `gallery/lib/consult*.js`, see `gallery/README.md`) |
| Founder page (photo, interview, figures, credentials, press, FAQ) | `src/pages/[lang]/[about].astro` (URL stays `/…/about-aissar-shawaqfeh/`, menu label “About the founder”) |
| Course portal: free courses, advanced paid courses (syllabus), formats, audiences, lesson videos | `src/content/portal.ts` (catalogue: `src/pages/[lang]/wound-care-education.astro`; portal page: `course-portal.astro`; browser code: `src/lib/portal-client.ts`; accounts server: `gallery/lib/portal*.js`, see `gallery/README.md`). Local test: start `portal-server` and `website-dev-portal` from `.claude/launch.json` in the work folder. |

### Feature flags (`src/config/site.ts → flags`)

| Flag | Default | Turn on only when |
| --- | --- | --- |
| `patientServicesConfirmed` | `false` | A licensed pathway for direct patient services is confirmed. Adds "Coordinate an assessment or referral" to the contact form. |
| `homeVisitsPage` | `false` | Home visits are confirmed as legally provided through a licensed entity (page not built yet). |
| `organizationConfirmed` | `false` | Speranza Health is a registered organisation. Emits `Organization` schema and makes it the publisher. |
| `brandNeutralNote` | `true` | Shows the short "educational, independent, brand-neutral" note on clinical pages. |

### Launch switches (`src/config/launch.ts`)

| Switch | Page | While `false` |
| --- | --- | --- |
| `shop` | `/{lang}/wound-care-shop/` (products in `src/content/shop.ts`) | Built and working at its URL, but never linked, `noindex`, and left out of the sitemap, site search and llms.txt. |
| `policies` | `/{lang}/payment-delivery-exchange/` (values in `policy`, `src/content/shop.ts`) | Same. Publish together with `shop`. |
| `courses` | `/{lang}/wound-care-courses/` (data in `src/content/courses.ts`) | Same. Until it is public, "Book the professional course" buttons go to a booking form instead. |

Set a switch to `true`, run `npm test` and push: the menu, footer, sitemap and search include the page automatically.

### Profiles

In `profiles`, only entries with `verified: true` appear on the site and in schema `sameAs`. Set YouTube to `verified: true` once the channel exists.

### Public name spelling

Confirmed by Ayser on 6 October 2026: **أيسر شواقفه** (Arabic) and **Aissar Shawaqfeh** (English, matching the CWS® certificate). Older spellings (Ayser Shawaqfeh, آيسر شواقفة, …) are kept only in schema `alternateName`, and the old About URL `/…/about-ayser-shawaqfeh/` 301-redirects to `/…/about-aissar-shawaqfeh/`.

To change the name again: edit `person.name`, `siteName` and `aboutSlug` in `src/config/site.ts`, move the old slug into `aboutSlugAliases`, search the page files for the old spelling, regenerate the OG images (`node scripts/make-og.mjs`) and run `npm test`.

## Editing clinical content

Clinical pages and articles are **data files**: Arabic and English copy sit side by side and share section ids. One template (`src/components/ClinicalBody.astro`) adds the author box, dates, educational note, contents list, warning callouts, related links, references and disclosure to every one of them.

| Content | File |
| --- | --- |
| Topic pages (chronic, pressure, diabetic foot, surgical, NPWT) — one complete page per wound type | `src/content/pages/*.ts` |
| Articles | `src/content/articles/NN-slug.ts` (picked up automatically) |
| Shared references | `src/content/refs.ts` |
| Education page | `src/pages/[lang]/wound-care-education.astro` |

**After editing clinical text**, update `reviewed` (the date of the real review) in that file. It is shown on the page and in the schema.

### Adding an article

1. Copy an existing file in `src/content/articles/`, give it the next number and a new English `slug`.
2. Set `topic` (the hub page it belongs to), `order`, `relatedArticles`, `refs` and both `ar` and `en` copies. Keep titles at or under 65 characters and descriptions at or under 160.
3. Only fill `medicalReviewer` with a physician who has agreed in writing to be named.
4. Run `npm test`. The article index, related-article cards on the hub page, sitemap and hreflang update automatically.

### Pictures, team and videos

- **Illustrations:** original diagrams in `src/components/Illustration.astro` (team, TIME, pressure points, foot check, NPWT parts, surgical wound). Each topic page picks one with `illustration:` in its data file. No wound or patient photos are used.
- **Professional photo:** save it in `public/images/` and set `person.photo` in `src/config/site.ts`. It appears at the top of the founder page.
- **Team:** the multidisciplinary specialties are listed in `team` in `src/config/site.ts`.
- **Videos:** add entries to `videos` in `src/content/videos.ts` (Instagram reel code or YouTube id, audience, topic card and titles in both languages). They appear on the Videos page (patients) or the Videos for professionals page, grouped by topic; topics without videos show "coming soon".

### Adding a video to a single page

Add a `video` object (`youtubeId`, titles and descriptions in both languages, `uploadDate`, ISO `duration`) to a page or article. It renders a privacy-friendly player that loads YouTube (no-cookie) only after a click, and emits `VideoObject` schema. Only use original videos. When the channel exists, set the YouTube profile to `verified: true` so the "Watch educational videos" button appears on the Education page.

## Review copy (preview without a server)

```bash
npm run build
python3 scripts/export-review.py /tmp/review   # relative-link copy of dist/, marked noindex
python3 scripts/review-hub.py /tmp/review      # adds a hub page listing every page in both languages
```

## Environment variables

Copy `.env.example` to `.env` (never commit `.env`), or set these in your host's dashboard:

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Production URL, default `https://speranzahealth.net`. Used for canonical, hreflang, sitemap and Open Graph. |
| `PUBLIC_GA4_ID` | Google Analytics 4 measurement ID (`G-…`). Leave empty to disable analytics and hide the cookie banner. |
| `PUBLIC_GSC_VERIFICATION` | Google Search Console HTML-tag token (the `content` value only). |

**Analytics behaviour.** GA4 loads only after the visitor clicks *Accept*. Before that, no Google requests are made and no cookies are set. The tracked events are `whatsapp_click`, `phone_click`, `email_click`, `cta_click`, `outbound_profile` and `generate_lead` (contact form). Every WhatsApp and email link pre-fills the approved message “مرحبًا، أرغب بالتواصل مع فريق سبيرانزا هيلث بخصوص استفسار.” followed by a readable source line such as “(عبر الموقع · صفحة التواصل)”, so you can see which page produced an enquiry even inside WhatsApp. The wording lives in `src/lib/links.ts` (`greeting`, `sourceLabel`). The precise `ref` code (e.g. `ar-home-hero`) stays in the analytics events.

## Contact form

The form stores nothing and needs no server. After validation it opens WhatsApp (or the visitor's email app) with a short pre-filled message that the visitor reviews and sends. It asks only for first name, preferred contact method and consent. It never requests photos, diagnoses or documents. Without JavaScript the form hides itself and the direct WhatsApp, phone and email links remain.

## Deployment

**Live setup (October 2026): GitHub Pages** from the repository `ayser912/speranzahealth.net`.

- Every push to `main` runs `.github/workflows/deploy.yml`: install, build, link and schema checks, then deploy. If a check fails, nothing is published.
- *Settings → Pages*: Source = **GitHub Actions**, custom domain = `speranzahealth.net`, **Enforce HTTPS** on. `public/CNAME` keeps the domain set.
- Analytics IDs go in *Settings → Secrets and variables → Actions → Variables* as `PUBLIC_GA4_ID` and `PUBLIC_GSC_VERIFICATION`. Then re-run the workflow.
- DNS at Name.com: four `A` records on the root domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and `CNAME www → ayser912.github.io`. Leave the Google Workspace `MX`/`TXT` records unchanged.
- GitHub Pages ignores `_redirects`, so the old About URLs use the generated HTML redirect pages (they carry a canonical tag to the new URL).
- In Google Search Console, add the domain property, verify it (DNS, or the `PUBLIC_GSC_VERIFICATION` tag), then submit `https://speranzahealth.net/sitemap.xml`.

Cloudflare Pages or Netlify also work: build command `npm run build`, output `dist`. Both use the generated `_redirects`. On Vercel, the generated `dist/vercel.json` holds the redirects. On plain hosting (cPanel), upload the contents of `dist/`. Redirects then fall back to the generated HTML redirect pages.

## Quality checks included

- `scripts/check-links.mjs`: every internal link and `#anchor` resolves.
- `scripts/check-schema.mjs`: valid JSON-LD with no Physician/LocalBusiness types and no dangling `@id`; exactly one H1 and no skipped heading levels; unique titles and descriptions; canonical, reciprocal hreflang (ar-JO, en-JO, x-default) and sitemap coverage; correct `lang`/`dir`.
- A build step (`src/lib/bidi-integration.mjs`) keeps "CWS®" rendering correctly inside Arabic text.

## Project structure

```
src/
  config/site.ts          single source of truth (facts, contact, flags)
  lib/routes.ts           page registry, paths, redirects
  lib/schema.ts           JSON-LD builders (Person, ProfilePage, BreadcrumbList, Article…)
  lib/i18n.ts             shared UI strings, date formatting
  lib/links.ts            WhatsApp/phone/email links with ref codes + UTM helper
  layouts/BaseLayout.astro  <head>: SEO, hreflang, OG, fonts, JSON-LD
  components/             Header, Footer, AuthorBox, References, Disclosure, …
  content/pages/          topic-page copy (AR + EN data)
  content/pro/            copy of the ABWM, community and professionals' videos pages (shared with the app)
  content/report-tool.ts  wound report tool fields and copy (shared with the app)
  content/articles/       article copy (AR + EN data), index.ts collects them
  content/refs.ts         verified references
  pages/[lang]/           Arabic + English routes (articles under pages/[lang]/articles/)
  pages/sitemap.xml.ts, robots.txt.ts, 404.astro
  pages/portal/app.json.ts  content file for the mobile app (/portal/app.json)
public/fonts/             self-hosted IBM Plex Sans Arabic (400/600/700) + Inter variable
public/og/                1200×630 sharing images
scripts/                  checks + OG image generator
docs/                     handover report, Google Business Profile preparation
mobile/                   Android + iOS app of Education and training (Expo) — see mobile/README.md
gallery/                  private gallery + portal/consultation server (Vercel) — see gallery/README.md
```
