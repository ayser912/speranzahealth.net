/**
 * Where the app talks to. Live by default; for local testing set them in mobile/.env.local, e.g.
 *   EXPO_PUBLIC_PORTAL_API=http://192.168.1.20:4600/portal/api
 *   EXPO_PUBLIC_CONTENT_URL=http://192.168.1.20:4321/portal/app.json
 */
export const PORTAL_API = (process.env.EXPO_PUBLIC_PORTAL_API || 'https://cases.speranzahealth.net/portal/api').replace(/\/$/, '');
export const CONTENT_URL = process.env.EXPO_PUBLIC_CONTENT_URL || 'https://speranzahealth.net/portal/app.json';
