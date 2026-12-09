import { PORTAL_API } from './config';

/**
 * Portal server calls (cases.speranzahealth.net/portal/api, the same server as the website's course portal).
 * The app identifies itself with `X-Speranza-App: 1` and signs in with a Bearer token (never a cookie).
 */
export interface ApiResult<T = any> { ok: boolean; status: number; data: T & { error?: string; fields?: Record<string, string> } }

export async function api<T = any>(path: string, opts: { method?: 'GET' | 'POST'; body?: object; token?: string | null } = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { 'X-Speranza-App': '1', Accept: 'application/json' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`${PORTAL_API}/${path}`, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers,
      body: opts.body ? JSON.stringify({ lang: 'en', ...opts.body }) : undefined,
      credentials: 'omit',
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({ error: 'server' }));
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'network' } as any };
  } finally {
    clearTimeout(timer);
  }
}

/** Plain-English messages for the server's error codes (the app is English only). */
export function errorText(e?: string, extra?: { left?: number; until?: number }): string {
  switch (e) {
    case 'network': return 'Could not connect. Check your internet connection and try again.';
    case 'wrong': return extra?.left != null && extra.left < 5
      ? `The email, username or password is not correct. ${extra.left} ${extra.left === 1 ? 'try' : 'tries'} left before the account is locked for 15 minutes.`
      : 'The email, username or password is not correct.';
    case 'locked': {
      const min = extra?.until ? Math.max(1, Math.ceil((extra.until - Date.now()) / 60000)) : 15;
      return `Too many wrong passwords. The account is locked for ${min} more minute${min === 1 ? '' : 's'}.`;
    }
    case 'busy': return 'Too many attempts. Please wait a while and try again.';
    case 'closed': return 'The platform is in development and sign-up is not open yet. We will announce when it opens.';
    case 'link': return 'This link has expired or was already used. Request a new one.';
    case 'auth': return 'Your session has ended. Please sign in again.';
    case 'invalid': return 'Please check the highlighted fields.';
    default: return 'Something went wrong. Please try again in a moment.';
  }
}

/** Messages for field errors returned by the server. */
export const fieldText: Record<string, string> = {
  name: 'Enter your full name (letters only, at least 2).',
  username: 'Use 3–24 lowercase letters, numbers, dots, dashes or underscores, starting and ending with a letter or number.',
  'username-taken': 'This username is already taken.',
  email: 'Enter a valid email address.',
  'email-taken': 'An account with this email already exists. Sign in instead, or reset your password.',
  password: 'Use 8 to 128 characters.',
  profession: 'Choose your profession.',
  country: 'Choose your country.',
  accept: 'Please accept the terms to create an account.',
  course: 'Choose a course.',
  format: 'Choose how you want to take the course.',
  audience: 'Choose who the request is for.',
  org: 'Enter the name of the company or facility.',
  participants: 'Enter the number of participants (2 to 1000).',
  location: 'Enter the city or venue for in-person training.',
  phone: 'Enter a valid phone number with the country code, or leave it empty.',
};
