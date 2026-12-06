/**
 * «بوابة التعليم والتدريب» sign-in screens (6 Dec 2026, Aissar): sign in, create an account, forgot password and
 * choose a new password. This is the only place on the site with these screens (src/components/EduAuth.astro on the
 * education page); the course portal and the gated pages send signed-out visitors here.
 * Talks to the portal server (src/content/portal.ts → portalApi) with the same calls the portal used:
 * me · login · register · forgot · reset · logout. Requests are text/plain JSON (no CORS preflight).
 * After signing in: back to `?next=` (same-site path only), otherwise the signed-in card shows.
 */
import { safeNext, rememberSignedIn } from './pro-gate';

type Mode = 'login' | 'register' | 'forgot' | 'reset';
type Cfg = { api: string; lang: 'ar' | 'en'; portal: string; ui: Record<string, any>; labels: { showPw: string; hidePw: string } };
const USERNAME = /^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/;
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,24}$/i;
const NAME = /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u;

export function initEduAuth() {
  const root = document.querySelector<HTMLElement>('[data-edu-auth]');
  const cfgEl = root?.querySelector('[data-ea-cfg]');
  if (!root || !cfgEl) return;
  const C = JSON.parse(cfgEl.textContent || '{}') as Cfg;
  const U = C.ui;
  const q = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector(sel) as T;
  const qa = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => [...scope.querySelectorAll(sel)] as T[];
  const status = q('[data-ea-status]');
  const auth = q('[data-pt-auth]');
  const inCard = q('[data-ea-in]');
  const msg = q('[data-pt-authmsg]');
  const tabs = q('[data-pt-authtabs]');
  const form = (m: Mode) => q<HTMLFormElement>(`[data-pt-form="${m}"]`);
  const params = new URLSearchParams(location.search);
  const next = safeNext(params.get('next'));
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const val = (f: HTMLFormElement, name: string) => String(new FormData(f).get(name) ?? '').trim();
  const track = (name: string, p: Record<string, string> = {}) => (window as any).siteTrack?.(name, p);

  async function api(path: string, body?: Record<string, unknown>) {
    const init: RequestInit = body === undefined
      ? { credentials: 'include', cache: 'no-store' }
      : { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ ...body, lang: C.lang }) };
    const r = await fetch(`${C.api}/${path}`, init);
    let data: any = {};
    try { data = await r.json(); } catch { /* empty */ }
    return { status: r.status, data };
  }
  function note(text = '', kind: 'info' | 'ok' | 'error' = 'info') {
    msg.textContent = text; msg.dataset.kind = kind; msg.hidden = !text;
  }
  function clearErrors(f: HTMLFormElement) {
    qa('[data-err]', f).forEach((e) => { e.textContent = ''; });
    qa('[aria-invalid]', f).forEach((e) => e.removeAttribute('aria-invalid'));
  }
  function showErrors(f: HTMLFormElement, fields: Record<string, string> = {}, general = '') {
    clearErrors(f);
    let first: HTMLElement | null = null;
    for (const [k, code] of Object.entries(fields)) {
      const box = q(`[data-err="${k}"]`, f);
      if (box) box.textContent = U.err[k]?.[code] ?? U.err[k]?.[k] ?? U.server;
      const input = f.querySelector<HTMLElement>(`[name="${k}"]`);
      if (input) { input.setAttribute('aria-invalid', 'true'); first ??= input; }
    }
    const g = q('[data-err="form"]', f);
    if (g) g.textContent = general;
    first?.focus();
  }
  async function busy(f: HTMLFormElement, fn: () => Promise<unknown>) {
    const btn = f.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    try { await fn(); }
    catch { showErrors(f, {}, U.offline); }
    finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
  }
  function show(mode: Mode, text = '', kind: 'info' | 'ok' | 'error' = 'info') {
    inCard.hidden = true;
    auth.hidden = false;
    tabs.hidden = mode === 'forgot' || mode === 'reset';
    qa<HTMLButtonElement>('[role="tab"]', tabs).forEach((t) => {
      const on = t.dataset.ptAuthtab === mode;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    });
    (['login', 'register', 'forgot', 'reset'] as Mode[]).forEach((m) => { form(m).hidden = m !== mode; clearErrors(form(m)); });
    note(text, kind);
  }
  function signedIn(user: { name: string }, welcome = false) {
    rememberSignedIn(true);
    if (next) { location.href = next; return; }
    auth.hidden = true;
    inCard.hidden = false;
    q('[data-ea-name]').textContent = user.name.trim().split(/\s+/)[0] || user.name;
    document.documentElement.classList.add('pro-in');
    if (welcome) status.textContent = '';
    history.replaceState(null, '', `${location.pathname}#entry`);
  }

  /* tabs and links between the screens */
  qa<HTMLElement>('[data-pt-authtab]').forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.ptAuthtab as Mode;
    show(m);
    form(m).querySelector<HTMLElement>('input')?.focus();
  }));
  tabs.addEventListener('keydown', (e) => {
    const list = qa<HTMLButtonElement>('[role="tab"]', tabs);
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (i + 1) % list.length;
    list[j].focus(); list[j].click();
  });
  qa('[data-pt-go="forgot"]').forEach((b) => b.addEventListener('click', () => {
    show('forgot');
    const email = val(form('login'), 'id');
    if (email.includes('@')) q<HTMLInputElement>('[name="email"]', form('forgot')).value = email;
    form('forgot').querySelector<HTMLElement>('input')?.focus();
  }));
  qa<HTMLButtonElement>('[data-pw-toggle]').forEach((b) => b.addEventListener('click', () => {
    const input = document.getElementById(b.getAttribute('aria-controls') || '') as HTMLInputElement | null;
    if (!input) return;
    const showPw = input.type === 'password';
    input.type = showPw ? 'text' : 'password';
    const label = showPw ? C.labels.hidePw : C.labels.showPw;
    b.setAttribute('aria-label', label); b.title = label; b.setAttribute('aria-pressed', String(showPw));
    input.focus();
  }));

  /* sign in: email + password */
  form('login').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('login');
    const id = val(f, 'id');
    const password = String(new FormData(f).get('password') ?? '');
    const fields: Record<string, string> = {};
    if (!id) fields.id = 'required'; else if (!EMAIL.test(id)) fields.id = 'email';
    if (!password) fields.password = 'required';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('login', { id, password });
      if (r.status === 200) { f.reset(); clearErrors(f); track('login', { method: 'education' }); return signedIn(r.data.user); }
      const d = r.data || {};
      showErrors(f, {}, d.error === 'locked' ? fill(U.locked, { m: Math.max(1, Math.ceil(((d.until || 0) - Date.now()) / 60000)) })
        : d.error === 'busy' ? U.busy
        : d.error === 'closed' ? U.closedLogin
        : d.error === 'wrong' ? (d.left > 0 && d.left < 5 ? fill(U.wrongLeft, { n: d.left }) : U.wrong)
        : U.server);
    });
  });

  /* new account */
  form('register').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('register');
    const v = { name: val(f, 'name'), username: val(f, 'username').toLowerCase(), email: val(f, 'email'), password: String(new FormData(f).get('password') ?? ''), profession: val(f, 'profession'), country: val(f, 'country'), accept: (f.elements.namedItem('accept') as HTMLInputElement).checked, website: val(f, 'website') };
    const fields: Record<string, string> = {};
    if (!NAME.test(v.name)) fields.name = 'name';
    if (!USERNAME.test(v.username)) fields.username = 'username';
    if (!EMAIL.test(v.email)) fields.email = 'email';
    if (v.password.length < 8) fields.password = 'password';
    if (!v.profession) fields.profession = 'profession';
    if (!v.country) fields.country = 'country';
    if (!v.accept) fields.accept = 'accept';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('register', v);
      if (r.status === 200) { f.reset(); track('sign_up', { method: 'education' }); return signedIn(r.data.user, true); }
      if (r.data?.fields) return showErrors(f, r.data.fields);
      showErrors(f, {}, r.data?.error === 'closed' ? U.closed : r.data?.error === 'busy' ? U.busy : U.server);
    });
  });

  /* forgot password → email with a link (the link opens the course portal, which forwards it here) */
  form('forgot').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('forgot');
    const email = val(f, 'email');
    if (!EMAIL.test(email)) return showErrors(f, { email: 'email' });
    busy(f, async () => {
      const r = await api('forgot', { email });
      if (r.status !== 200) return showErrors(f, r.data?.fields || {}, r.data?.fields ? '' : U.server);
      clearErrors(f);
      note(r.data.mail === false ? U.forgotNoMail : U.forgotSent, r.data.mail === false ? 'error' : 'ok');
    });
  });

  /* choose a new password (?u=…&reset=…) */
  form('reset').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('reset');
    const password = String(new FormData(f).get('password') ?? ''), password2 = String(new FormData(f).get('password2') ?? '');
    if (password.length < 8) return showErrors(f, { password: 'password' });
    if (password !== password2) { showErrors(f, {}); q('[data-err="password2"]', f).textContent = U.err.password.match; return; }
    busy(f, async () => {
      const r = await api('reset', { u: params.get('u'), t: params.get('reset'), password });
      if (r.status === 200) { f.reset(); return signedIn(r.data.user, true); }
      if (r.data?.error === 'link') { history.replaceState(null, '', `${location.pathname}#entry`); show('forgot', U.resetBad, 'error'); return; }
      showErrors(f, r.data?.fields || {}, r.data?.fields ? '' : U.server);
    });
  });

  q('[data-ea-out]').addEventListener('click', async () => {
    try { await api('logout', {}); } catch { /* the cookie expires anyway */ }
    document.documentElement.classList.remove('pro-in');
    rememberSignedIn(false);
    show('login', U.loggedOut, 'ok');
  });

  /* start */
  async function start() {
    status.textContent = U.loading;
    status.hidden = false;
    try {
      const r = await api('me');
      status.hidden = true;
      const user = r.status === 200 ? r.data.user ?? null : null;
      if (params.get('reset') && params.get('u')) return show('reset');
      if (user) return signedIn(user);
      rememberSignedIn(false);
      const view = params.get('view');
      show(view === 'register' ? 'register' : view === 'forgot' ? 'forgot' : 'login', params.get('deleted') ? U.deleted : '', params.get('deleted') ? 'ok' : 'info');
    } catch {
      status.textContent = U.offline;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-secondary pt-retry'; b.textContent = U.retry;
      b.addEventListener('click', () => { b.remove(); start(); });
      status.after(b);
    }
  }
  start();
}
