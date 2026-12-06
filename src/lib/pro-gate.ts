/**
 * Education and training sign-in gate (6 Dec 2026, Aissar item 7): the professionals' pages open only for
 * signed-in healthcare professionals (one account: the course-portal account, email + password).
 *
 * - `initProGate()` runs on gated pages (routes `proGated`). BaseLayout adds `html.pg-locked` before paint;
 *   this asks the portal server who is signed in and either opens the page or shows the sign-in card.
 *   Without JavaScript nothing is locked (the content is in the HTML anyway; this is access, not secrecy).
 * - The sign-in itself is «بوابة التعليم والتدريب» on the education page (src/lib/edu-auth.ts).
 * The session is the portal's HttpOnly cookie on the server host (src/content/portal.ts → portalApi).
 */
export type ProUser = { name: string; email: string } | null;

export async function whoAmI(api: string): Promise<ProUser> {
  const r = await fetch(`${api}/me`, { credentials: 'include', cache: 'no-store' });
  if (!r.ok) return null;
  const d = await r.json().catch(() => ({}));
  return d.user ?? null;
}

/** Only same-site paths may be used as the page to return to after signing in. */
export function safeNext(v: string | null): string {
  return v && /^\/(ar|en)\/[\w\-/]*\/?(\?[\w=&%.\-]*)?(#[\w-]*)?$/.test(v) ? v : '';
}

export function initProGate() {
  const gate = document.querySelector<HTMLElement>('[data-pro-gate]');
  if (!gate) return;
  const api = gate.dataset.api!;
  const root = document.documentElement;
  const set = (state: 'checking' | 'out' | 'error') => { gate.dataset.state = state; };
  const open = () => { root.classList.remove('pg-locked'); gate.hidden = true; };
  async function check() {
    set('checking');
    try {
      const user = await whoAmI(api);
      if (user) return open();
      set('out');
    } catch {
      set('error');
    }
  }
  gate.querySelector('[data-pg-retry]')?.addEventListener('click', check);
  check();
}
