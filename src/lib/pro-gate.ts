/**
 * Education and training sign-in gate (6 Dec 2026, Aissar item 7): the professionals' pages open only for
 * signed-in healthcare professionals (one account: the course-portal account, email + password).
 *
 * - `initProGate()` runs on gated pages (routes `proGated`). BaseLayout adds `html.pg-locked` before paint;
 *   this asks the portal server who is signed in and either opens the page or shows the sign-in card.
 *   Without JavaScript nothing is locked (the content is in the HTML anyway; this is access, not secrecy).
 * - `initEntryForm()` is the email + password form on the education page (the section's entrance).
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

export function initEntryForm() {
  const box = document.querySelector<HTMLElement>('[data-pro-entry]');
  if (!box) return;
  const api = box.dataset.api!;
  const f = box.querySelector<HTMLFormElement>('form')!;
  const msg = box.querySelector<HTMLElement>('[data-pe-msg]')!;
  const T = JSON.parse(box.dataset.t || '{}') as Record<string, string>;
  const next = safeNext(new URLSearchParams(location.search).get('next'));
  const say = (text: string, kind = 'error') => { msg.textContent = text; msg.dataset.kind = kind; msg.hidden = !text; };
  const signedIn = (user: NonNullable<ProUser>) => {
    if (next) { location.href = next; return; }
    box.dataset.state = 'in';
    document.documentElement.classList.add('pro-in');
    const hello = box.querySelector<HTMLElement>('[data-pe-name]');
    if (hello) hello.textContent = user.name.trim().split(/\s+/)[0] || user.name;
  };

  whoAmI(api).then((u) => { if (u) signedIn(u); else box.dataset.state = 'out'; }).catch(() => { box.dataset.state = 'out'; });

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(f);
    const id = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(id)) return say(T.email);
    if (!password) return say(T.password);
    const btn = f.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    btn.disabled = true;
    say(T.wait, 'info');
    try {
      const r = await fetch(`${api}/login`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ id, password, lang: document.documentElement.lang.startsWith('ar') ? 'ar' : 'en' }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 200 && d.user) { say(''); f.reset(); (window as any).siteTrack?.('login', { method: 'education' }); return signedIn(d.user); }
      say(d.error === 'locked' ? T.locked : d.error === 'busy' ? T.busy : d.error === 'wrong' ? T.wrong : T.server);
    } catch {
      say(T.offline);
    } finally {
      btn.disabled = false;
    }
  });

  box.querySelector('[data-pe-out]')?.addEventListener('click', async () => {
    try { await fetch(`${api}/logout`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: '{}' }); } catch { /* cookie expires anyway */ }
    box.dataset.state = 'out';
    document.documentElement.classList.remove('pro-in');
  });
  box.querySelectorAll<HTMLButtonElement>('[data-pw-toggle]').forEach((b) => b.addEventListener('click', () => {
    const input = document.getElementById(b.getAttribute('aria-controls') || '') as HTMLInputElement | null;
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
  }));
}
