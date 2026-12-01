# Speranza Health redesign — implementation report (1 Dec 2026)

Branch `redesign-2026-12` · not published (production deploys only from `main`).
Audit and plan: `01-audit.md`. Screenshots: `Speranza health/redesign-2026-12/screenshots/` (work folder, outside the repo).

Aissar's decisions for this redesign (asked 1 Dec 2026): full editorial homepage · calm motion · references shown on
guides and articles · full footer with columns. They are recorded at the top of `CLAUDE.md`.

## 1. Design system

| Part | What changed | Where |
| --- | --- | --- |
| Colour tokens | Forest #174B3A, Deep #10372D, Gold #C4A15A (decorative), Gold-ink #7A5A1C (text), Ivory #F8F7F2, Sage #E8EEE8, Charcoal #292F2C, White. Legacy names kept as aliases, so every page inherited the palette; hard-coded old greens/golds replaced in all stylesheets | `global.css` `:root`, `platform.css` |
| Typography | IBM Plex Sans Arabic + Inter (self-hosted, unchanged). Fluid scale: body 16–18px, card 20–23px, section 30–40px (`--step-sec`), hero 36–60px (`--step-hero`), small 14px; balanced headings | `global.css` |
| Spacing, radii, shadows | `--sp-1…9`, `--section-y`, `--radius-s/m/l`, `--shadow-1/2` | `global.css` |
| Buttons | Pill buttons: primary, secondary, light and outline-light (for dark bands), editorial text link with arrow (mirrors in RTL) | `global.css` |
| Forms | 3.5:1 field borders, hover/focus states, error state, 44–48px targets | `global.css`, `platform.css` |
| Header | Same structure (logo · language · consultation · menu). Now sticky; compacts after the first scroll; on phones it steps aside while scrolling down and returns on the way up | `Header.astro`, `BaseLayout.astro`, `global.css` |
| Side menu | Slides in (was a growing circle). Fixed a pre-existing bug: an open sub-menu stayed visible on the page while the menu was closed (reduced-motion visitors saw it) | `global.css`, `motion.css` |
| Footer | Full footer: brand column (logo, description, contact icons), three visible link columns, educational + emergency note, legal line | `Footer.astro`, `global.css` |
| Motion | Calm: fade + 10–12px rise, 180–350ms interactions, 220ms page cross-fade, no ripples/floating logo/ticker/drifting background, reading progress, back-to-top. Everything off with reduced motion | `motion.css`, `BaseLayout.astro` |
| Academy navigation | Second bar on every professional page («أكاديمية سبيرانزا») | `AcademyNav.astro` |

## 2. Redesigned pages

- **Homepage** (`index.astro`, AR + EN): 12 sections — hero, two audience paths, announcements, specialties index,
  founder band, how it works, team, articles, healing journeys, academy, videos, contact. Every fact comes from existing
  data (site.ts, portal.ts, consult flow, article files); nothing invented.
- **All guides and the 20 articles** (`ClinicalBody.astro`): editorial header (eyebrow, title, lead, byline),
  sticky numbered table of contents with scroll-spy on wide screens, references restored (collapsible), reading progress.
- **Every other page** (hub, founder, contact, consultation, videos, dressings, education, ABWM, community, portal,
  search, hidden shop/courses/policies) inherits the system through shared classes and tokens.

## 3. Medical tools

| Tool | Preserved | Improved | Verified |
| --- | --- | --- | --- |
| Wound report tool | Area (L×W), % change vs previous area, tissue %, exudate, infection signs, pain, care plan, photo, print/PDF, copy text, clear | Numbered sections + section navigator (marks filled sections), inline range validation that blocks an invalid report, privacy statement checked against the code, `autocomplete="off"`, mobile action bar, print margins | 11/11 automated checks in AR and EN (area 12 cm² and −20%, tissue warning, pain 12 rejected, report content, buttons, clear, **no request to any other host**) |
| Dressings finder | Tags and one-tag matching rule from `dressings.ts`, card highlighting | 3 numbered steps (group → situation → list of matching dressings with links), educational disclaimer | 7/7 checks: results equal the cards whose tags include the situation |

Privacy statement wording (both languages) states only what the code does: processing in the browser, nothing sent or
kept, photo never uploaded, analytics (after consent only) counts that a report was created. No storage location named.

## 4. Academy

Sub-navigation on every professional page; catalogue and portal restyled through tokens. No new course logic, prices,
accounts or certificates. Tested against the local portal server: sign-in screen → sign-up of a throwaway test account
→ dashboard → free courses → self-service account deletion (all PASS).

## 5. Healing journeys gallery

Public page keeps the photo veil. Private gallery: palette and shapes only (`gallery/public/static/app.css`).
Security verified in code and on the local server: personal link + 5-digit code (hash only), 7-day default expiry,
5-try lock, per-viewer watermark rendered server-side per request, media 401 without a session, `X-Robots-Tag:
noindex` on every response. The gallery's open/in-preparation status is now one switch (`launch.galleryOpen`),
read by the gallery page and the homepage.

## 6. Performance (lab measurement, not Lighthouse)

Lighthouse is not installed on this laptop; measured with Chrome through Playwright: phone viewport, ~1.6 Mbps
/ 150 ms network, 4× CPU slowdown, production build served locally.

| Page | LCP | CLS | JS | Transfer |
| --- | --- | --- | --- | --- |
| /ar/ (redesign) | 1.82 s | 0.005 | 3 KB | 267 KB |
| /en/ | 1.58 s | 0.005 | 3 KB | 135 KB |
| /ar/pressure-injury-care/ | 1.62 s | 0.000 | 3 KB | 243 KB |
| /ar/advanced-wound-dressings/ | 1.61 s | 0.000 | 3 KB | 396 KB |
| /ar/wound-report-tool/ | 1.66 s | 0.000 | 6 KB | 246 KB |
| live site /ar/ today (before) | 3.28 s | 0.000 | 2 KB | 236 KB |

Targets LCP < 2.5 s and CLS < 0.1 are met in this lab setting. Arabic fonts (178 KB, three weights) are the largest
cost. INP was not measured (needs real-user data); pages run 3–6 KB of JavaScript.
The live comparison is over the internet while the redesign was served locally, so treat it as indicative only.
Re-run PageSpeed Insights on the live URLs after publishing.

## 7. Accessibility

- Contrast: every text/background pair in the palette passes WCAG AA (charcoal/ivory 12.7:1, secondary text 6.5–7.6:1,
  forest links 8.5–10:1, gold-ink text 5.3–6.4:1, light text on deep green 6.6–13:1); field borders 3.5:1, focus ring 4.6:1.
  Gold #C4A15A (2.4:1) is used only for decoration.
- Sweep of 88 pages × 2 widths (390, 1440): no horizontal overflow, no image without alt, no unnamed link/button,
  no unlabelled field, no duplicate id, lang/dir present. Target size: only inline links inside sentences (exempt
  under WCAG 2.2 2.5.8); the portal's small link-buttons were raised to 24px.
- Kept: skip link, visible focus ring, keyboard-trapped side menu with Escape, `aria-current` in menus/TOC/academy bar,
  live regions for tool status and errors, reduced motion.

## 8. SEO verification

`npm test`: 6 360 internal links, 0 errors; 76 indexable pages, 76 sitemap URLs, 0 schema errors.
Route list before/after: 101 HTML routes, none missing, none added. Sitemap URLs identical. Canonical, hreflang
(ar, en, x-default), JSON-LD builders, redirects, robots, llms.txt, IndexNow job: unchanged. Homepage gains a visible
H1 («العناية بالجروح بالعلم والأمل», with «سبيرانزا هيلث» in the same H1). Hidden pages still `noindex`.
Pre-existing warnings: two English article descriptions are 176–177 characters (may be truncated in results).

## 9. Files

Modified: `CLAUDE.md`, `gallery/public/static/app.css`, `src/components/{ClinicalBody,ContactIcons,DressingArt,Footer,Header}.astro`,
`src/config/launch.ts`, `src/layouts/BaseLayout.astro`, `src/pages/[lang]/{index,advanced-wound-dressings,healing-journeys,wound-report-tool}.astro`,
`src/pages/references-export.html.ts` (colours), `src/styles/{global,motion,platform}.css`.
New: `src/components/AcademyNav.astro`, `src/components/References.astro`, `docs/redesign-2026-12/`.

## 10. Unresolved / for Aissar

1. **Review before publishing** — nothing is live. Pages to look at first: homepage (AR/EN, phone), one guide, the report tool.
2. **Wording to approve**: homepage section copy (hero headline, audience panels, specialty blurbs, "how it works"),
   the label «أكاديمية سبيرانزا / Speranza Academy», the report-tool privacy statement.
3. Founder photo now leads the homepage hero; confirm this is the photo you want there.
4. Lighthouse / PageSpeed and real-user INP still to measure on the live site after publishing.
5. Two English article descriptions over 160 characters (pre-existing).
6. Gallery restyle reaches cases.speranzahealth.net only when merged to `main` (Vercel deploys from `main`).
7. Unused CSS from the old homepage/ticker could be pruned later (no visual effect).

## 11. Deploying

```bash
cd website
git checkout redesign-2026-12
npm test                      # must pass
git checkout main
git merge redesign-2026-12
git push                      # GitHub Actions builds, checks and publishes in ~2 minutes; gallery redeploys on Vercel
```
To undo after publishing: `git revert -m 1 <merge-commit>` then `git push`.

## 12. Second review (Aissar, 1 Dec 2026)

| Request | Done |
| --- | --- |
| Remove everything about the founder from the homepage; keep him in the footer links only | Hero photo, CWS® card, "founded by" line and founder band removed; the hero now shows the logo emblem. The homepage ABWM card no longer says "led by …". The meta description no longer names him. Still present by design: «عن المؤسس» in the footer, and the site-wide structured data / `author` meta tag (invisible) |
| Merge the professional menu into one tidy section named «التعليم والتدريب», no repeats | Side-menu group, footer column and the bar on professional pages now share one name and one list: كل الكورسات · بوابة الكورسات · فيديوهات تعليمية · التحضير لامتحان ABWM · مجتمع العناية بالجروح · أداة تقارير الجروح. «أكاديمية سبيرانزا» dropped. Homepage: link lists removed from the audience panels (they repeated later sections); duplicate privacy link removed from the footer |
| Remove the note at the bottom of the footer | Removed (clinical pages keep their own notes) |
| Smaller text, like professional international sites | Body 16px (was up to 18px), page titles max 40px (was 49px), hero max 48px (was 60px), section titles max 36px; large hard-coded headings scaled by 0.86; buttons 15px |
| 10 colour proposals from the logo's colours | Shown in the conversation (logo green #064F3D and gold #C9A35F as the base); nothing applied until Aissar picks one |

Checks after the changes: `npm test` 0 link / 0 schema errors, 101 routes and sitemap unchanged, layout sweep clean
(only inline links inside consent sentences, which WCAG exempts).
