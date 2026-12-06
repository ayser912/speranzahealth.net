// @ts-check
import { defineConfig } from 'astro/config';
import bidiFix from './src/lib/bidi-integration.mjs';
import hostRedirects from './src/lib/redirects-integration.mjs';
import searchIndex from './src/lib/search-integration.mjs';
import refsExport from './src/lib/refs-export-integration.mjs';
import { redirects } from './src/lib/routes.ts';

// The production URL is read from SITE_URL so staging/preview builds can override it.
const site = process.env.SITE_URL || 'https://speranzahealth.net';
const redirectList = redirects();

export default defineConfig({
  site,
  trailingSlash: 'always',
  // 6 Dec 2026 (site audit): the stylesheet grew to ~150 KB, so it is a separate cached file instead of being repeated
  // inside every page (was 'always' when the CSS was small).
  build: { format: 'directory', inlineStylesheets: 'never' },
  compressHTML: true,
  prefetch: false,
  // Static fallback pages (meta refresh + canonical) for hosts without redirect rules.
  redirects: Object.fromEntries(redirectList.filter(([from]) => from !== '/').map(([from, to]) => [from.replace(/\/$/, '') || '/', to])),
  integrations: [bidiFix(), hostRedirects(redirectList), searchIndex(), refsExport()],
});
