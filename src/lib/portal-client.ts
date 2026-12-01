/**
 * Browser code for the course portal (/…/course-portal/). Talks to the portal server in the gallery app
 * (src/content/portal.ts → portalApi). The session is an HttpOnly cookie on the server host, sent with
 * credentials: 'include'. Requests are text/plain JSON so no CORS preflight is needed.
 * Two message sets: `U` = sign-in screens (page language), `E` = signed-in area and courses (always English).
 */
type Progress = Record<string, { s: string; d?: string }>;
type Req = { id: string; ref: string; course: string; format: string; audience: string; participants: number; status: string; createdAt: string };
type User = { name: string; username: string; email: string; profession: string; country: string; lang: string; createdAt: string; progress: Progress; requests: Req[] };
type Item = { id: string; title: string };
type Ui = Record<string, any> & { err: Record<string, Record<string, string>>; status: Record<string, string> };
type Data = {
  api: string; lang: 'ar' | 'en'; here: string; ui: Ui; ue: Ui; free: Item[]; advanced: Item[];
  names: { formats: Record<string, string>; audiences: Record<string, string>; professions: Record<string, string> };
  labels: { show: string; hide: string };
};
type AuthMode = 'login' | 'register' | 'forgot' | 'reset';
type Tab = 'free' | 'advanced' | 'requests' | 'account';
const TABS: Tab[] = ['free', 'advanced', 'requests', 'account'];
const USERNAME = /^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/;
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,24}$/i;
const NAME = /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u;

export function initPortal() {
  const root = document.querySelector<HTMLElement>('[data-portal]');
  const dataEl = document.getElementById('portal-data');
  if (!root || !dataEl) return;
  const D = JSON.parse(dataEl.textContent || '{}') as Data;
  const U = D.ui;
  const E = D.ue;
  const q = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector(sel) as T;
  const qa = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => [...scope.querySelectorAll(sel)] as T[];
  const statusEl = q('[data-pt-status]');
  const auth = q('[data-pt-auth]');
  const dash = q('[data-pt-dash]');
  const authMsg = q('[data-pt-authmsg]');
  const form = (name: string) => q<HTMLFormElement>(`[data-pt-form="${name}"]`);
  const courses = qa('[data-pt-course]');
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const titleOf = (list: Item[], id: string | null) => list.find((c) => c.id === id)?.title ?? '';
  const track = (name: string, params: Record<string, string> = {}) => (window as any).siteTrack?.(name, params);
  /** Dates appear only in the signed-in area, which is English. */
  const date = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

  let user: User | null = null;

  /* ------------------------------------------------------------ helpers */
  async function api(path: string, body?: Record<string, unknown>) {
    const init: RequestInit = body === undefined
      ? { credentials: 'include', cache: 'no-store' }
      : { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ ...body, lang: D.lang }) };
    const r = await fetch(`${D.api}/${path}`, init);
    let data: any = {};
    try { data = await r.json(); } catch { /* empty */ }
    return { status: r.status, data };
  }
  /** Status line under the page title. `en` = the message belongs to the English signed-in area. */
  function say(msg = '', kind: 'info' | 'ok' | 'error' = 'info', en = false) {
    statusEl.textContent = msg;
    statusEl.dataset.kind = kind;
    statusEl.hidden = !msg;
    statusEl.lang = en ? 'en' : D.lang;
    if (en) statusEl.dir = 'ltr'; else statusEl.removeAttribute('dir');
  }
  /** Messages for a form: English inside the signed-in area, page language on the sign-in screens. */
  const dictFor = (f: Element) => (dash.contains(f) ? E : U);
  function note(msg = '', kind: 'info' | 'ok' | 'error' = 'info') {
    authMsg.textContent = msg;
    authMsg.dataset.kind = kind;
    authMsg.hidden = !msg;
  }
  function setUrl(params: Record<string, string>, push = false) {
    const s = new URLSearchParams(params).toString();
    const url = `${location.pathname}${s ? `?${s}` : ''}`;
    if (push) history.pushState(null, '', url); else history.replaceState(null, '', url);
  }
  /** Moves focus to the view's heading; scrolls to the top of the portal (or to `target`, e.g. the enrolment form). */
  function focusHeading(scope: HTMLElement, target: HTMLElement = root) {
    const h = scope.querySelector<HTMLElement>('h2, h3, h4');
    if (!h) return;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function clearErrors(f: HTMLFormElement) {
    qa('[data-err]', f).forEach((e) => { e.textContent = ''; });
    qa('[aria-invalid]', f).forEach((e) => e.removeAttribute('aria-invalid'));
  }
  /** Shows field errors ({ field: code }) and a general one; focuses the first invalid field. */
  function showErrors(f: HTMLFormElement, fields: Record<string, string> = {}, general = '') {
    clearErrors(f);
    const M = dictFor(f);
    let first: HTMLElement | null = null;
    for (const [k, code] of Object.entries(fields)) {
      const box = q(`[data-err="${k}"]`, f);
      if (box) box.textContent = M.err[k]?.[code] ?? M.err[k]?.[k] ?? M.server;
      const input = f.querySelector<HTMLElement>(`[name="${k}"]`);
      if (input) { input.setAttribute('aria-invalid', 'true'); first ??= input; }
    }
    const g = q('[data-err="form"]', f);
    if (g) g.textContent = general;
    first?.focus();
  }
  async function busy<T>(f: HTMLFormElement, fn: () => Promise<T>) {
    const btn = f.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (btn) btn.disabled = true;
    try { return await fn(); }
    catch { showErrors(f, {}, dictFor(f).offline); return null; }
    finally { if (btn) btn.disabled = false; }
  }
  const val = (f: HTMLFormElement, name: string) => String(new FormData(f).get(name) ?? '').trim();

  /* ------------------------------------------------------------ tabs (keyboard as in the ARIA pattern) */
  function tabKeys(list: HTMLElement) {
    list.addEventListener('keydown', (e) => {
      const tabs = qa<HTMLButtonElement>('[role="tab"]', list).filter((t) => !t.hidden);
      const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
      if (i < 0) return;
      const rtl = getComputedStyle(list).direction === 'rtl';
      const step = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
      let j = step ? (i + step + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      tabs[j].focus();
      tabs[j].click();
    });
  }
  function selectTab(list: HTMLElement, attr: string, value: string) {
    qa<HTMLButtonElement>('[role="tab"]', list).forEach((t) => {
      const on = t.getAttribute(attr) === value;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
  }

  /* ------------------------------------------------------------ views */
  function hideAll() {
    auth.hidden = true;
    dash.hidden = true;
    courses.forEach((c) => { c.hidden = true; });
  }
  function showAuth(mode: AuthMode, msg = '', kind: 'info' | 'ok' | 'error' = 'info') {
    hideAll();
    auth.hidden = false;
    const tabs = q('[data-pt-authtabs]');
    tabs.hidden = mode === 'forgot' || mode === 'reset';
    if (mode === 'login' || mode === 'register') selectTab(tabs, 'data-pt-authtab', mode);
    (['login', 'register', 'forgot', 'reset'] as AuthMode[]).forEach((m) => { form(m).hidden = m !== mode; clearErrors(form(m)); });
    note(msg, kind);
  }
  function showDash(tab: Tab = 'free') {
    if (!user) return showAuth('login');
    hideAll();
    dash.hidden = false;
    selectTab(q('[data-pt-maintabs]'), 'data-pt-tab', tab);
    qa('[data-pt-panel]').forEach((p) => { p.hidden = p.dataset.ptPanel !== tab; });
    if (tab !== 'advanced') closeEnrol();
    render();
  }
  function openCourse(id: string, push = false) {
    const art = courses.find((c) => c.dataset.ptCourse === id);
    if (!art) return showDash('free');
    if (!user) {
      setUrl({ course: id }, push);
      return showAuth('login', fill(U.signedOutCourse, { c: titleOf(D.free, id) }));
    }
    hideAll();
    art.hidden = false;
    setUrl({ course: id }, push);
    renderDone(id);
    focusHeading(art);
    if (!user.progress[id]) {
      user.progress[id] = { s: new Date().toISOString() };
      api('progress', { course: id }).then((r) => { if (r.status === 200 && user) user.progress = r.data.progress; }).catch(() => {});
    }
  }

  /* ------------------------------------------------------------ rendering */
  function render() {
    if (!user) return;
    q('[data-pt-name]').textContent = user.name;
    // free courses
    const done = D.free.filter((c) => user!.progress[c.id]?.d).length;
    q('[data-pt-progress]').textContent = fill(E.progress, { d: done, t: D.free.length });
    q('[data-pt-bar]').style.width = `${Math.round((done / D.free.length) * 100)}%`;
    qa('[data-pt-free]').forEach((li) => {
      const p = user!.progress[li.dataset.ptFree!];
      const st = p?.d ? 'done' : p ? 'started' : 'none';
      const chip = q('[data-pt-state]', li);
      chip.textContent = st === 'done' ? E.done : st === 'started' ? E.started : E.notStarted;
      li.dataset.state = st;
    });
    // requests
    const list = q('[data-pt-reqlist]');
    list.replaceChildren();
    const reqs = user.requests || [];
    const open = reqs.filter((r) => r.status === 'new' || r.status === 'coordinating').length;
    const count = q('[data-pt-reqcount]');
    count.textContent = String(reqs.length);
    count.hidden = !reqs.length;
    if (!reqs.length) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = E.noRequests;
      list.append(li);
    }
    for (const r of reqs) {
      const li = document.createElement('li');
      li.className = 'pt-req';
      const h = document.createElement('strong');
      h.textContent = titleOf(D.advanced, r.course) || r.course;
      const meta = document.createElement('span');
      meta.className = 'muted';
      meta.textContent = [D.names.formats[r.format], D.names.audiences[r.audience], r.audience !== 'individual' ? `${E.participants}: ${r.participants}` : '', `${E.reqRef}: ${r.ref}`, `${E.reqDate}: ${date(r.createdAt)}`].filter(Boolean).join(' · ');
      const st = document.createElement('span');
      st.className = `pt-st pt-st-${r.status}`;
      st.textContent = E.status[r.status] ?? r.status;
      li.append(h, st, meta);
      list.append(li);
    }
    q('[data-pt-tab="requests"]').dataset.open = String(open);
    // account
    const acc = q('[data-pt-acc]');
    acc.replaceChildren();
    const rows: Array<[string, string, boolean?]> = [
      [E.accName, user.name], [E.accUser, user.username, true], [E.accEmail, user.email, true],
      [E.accProf, D.names.professions[user.profession] ?? user.profession], [E.accCountry, user.country], [E.accSince, date(user.createdAt)],
    ];
    for (const [k, v, ltr] of rows) {
      const div = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v; if (ltr) dd.dir = 'ltr';
      div.append(dt, dd);
      acc.append(div);
    }
  }
  function renderDone(id: string) {
    const btn = q<HTMLButtonElement>(`[data-pt-done="${id}"]`);
    if (!btn || !user) return;
    const isDone = !!user.progress[id]?.d;
    btn.textContent = isDone ? E.markUndo : E.markDone;
    btn.classList.toggle('btn-primary', !isDone);
    btn.classList.toggle('btn-secondary', isDone);
    btn.setAttribute('aria-pressed', String(isDone));
  }

  /* ------------------------------------------------------------ routing */
  function route() {
    const p = new URLSearchParams(location.search);
    if (p.get('reset') && p.get('u')) return showAuth('reset');
    const course = p.get('course');
    const enrol = p.get('enrol');
    if (!user) {
      const msg = course ? fill(U.signedOutCourse, { c: titleOf(D.free, course) }) : enrol ? fill(U.signedOutEnrol, { c: titleOf(D.advanced, enrol) }) : '';
      return showAuth(p.get('view') === 'register' ? 'register' : 'login', msg);
    }
    if (course && D.free.some((c) => c.id === course)) return openCourse(course);
    if (enrol) { showDash('advanced'); return openEnrol(enrol); }
    const tab = p.get('tab') as Tab;
    showDash(TABS.includes(tab) ? tab : 'free');
  }
  function afterSignIn(msg: string) {
    const p = new URLSearchParams(location.search);
    p.delete('view');
    setUrl(Object.fromEntries(p));
    route();
    say(msg, 'ok', true);
  }

  /* ------------------------------------------------------------ auth forms */
  qa('[data-pt-authtab]').forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.ptAuthtab as AuthMode;
    showAuth(m);
    form(m).querySelector<HTMLElement>('input')?.focus();
  }));
  tabKeys(q('[data-pt-authtabs]'));
  qa('[data-pt-go="forgot"]').forEach((b) => b.addEventListener('click', () => {
    showAuth('forgot');
    const email = val(form('login'), 'id');
    if (email.includes('@')) q<HTMLInputElement>('[name="email"]', form('forgot')).value = email;
    form('forgot').querySelector<HTMLElement>('input')?.focus();
  }));
  qa<HTMLButtonElement>('[data-pw-toggle]').forEach((b) => b.addEventListener('click', () => {
    const input = document.getElementById(b.getAttribute('aria-controls') || '') as HTMLInputElement | null;
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.textContent = show ? D.labels.hide : D.labels.show;
    b.setAttribute('aria-pressed', String(show));
  }));

  form('login').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('login');
    const id = val(f, 'id'), password = String(new FormData(f).get('password') ?? '');
    const fields: Record<string, string> = {};
    if (!id) fields.id = 'required';
    if (!password) fields.password = 'required';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('login', { id, password });
      if (r.status === 200) { user = r.data.user; f.reset(); clearErrors(f); return afterSignIn(''); }
      const d = r.data || {};
      const msg = d.error === 'locked' ? fill(U.locked, { m: Math.max(1, Math.ceil(((d.until || 0) - Date.now()) / 60000)) })
        : d.error === 'busy' ? U.busy
        : d.error === 'wrong' ? (d.left > 0 && d.left < 5 ? fill(U.wrongLeft, { n: d.left }) : U.wrong)
        : U.server;
      showErrors(f, {}, msg);
    });
  });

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
    if (v.country.length < 2) fields.country = 'country';
    if (!v.accept) fields.accept = 'accept';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('register', v);
      if (r.status === 200) { user = r.data.user; f.reset(); track('sign_up', { method: 'portal' }); return afterSignIn(E.welcome); }
      if (r.data?.fields) return showErrors(f, r.data.fields);
      showErrors(f, {}, r.data?.error === 'busy' ? dictFor(f).busy : dictFor(f).server);
    });
  });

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

  form('reset').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('reset');
    const password = String(new FormData(f).get('password') ?? ''), password2 = String(new FormData(f).get('password2') ?? '');
    if (password.length < 8) return showErrors(f, { password: 'password' });
    if (password !== password2) { showErrors(f, {}); q('[data-err="password2"]', f).textContent = U.err.password.match; return; }
    const p = new URLSearchParams(location.search);
    busy(f, async () => {
      const r = await api('reset', { u: p.get('u'), t: p.get('reset'), password });
      if (r.status === 200) { user = r.data.user; f.reset(); setUrl({}); return afterSignIn(E.resetDone); }
      if (r.data?.error === 'link') { setUrl({}); showAuth('forgot', U.resetBad, 'error'); return; }
      showErrors(f, r.data?.fields || {}, r.data?.fields ? '' : U.server);
    });
  });

  /* ------------------------------------------------------------ dashboard */
  q('[data-pt-logout]').addEventListener('click', async () => {
    try { await api('logout', {}); } catch { /* the cookie expires anyway */ }
    user = null;
    setUrl({});
    showAuth('login', U.loggedOut, 'ok');
    say('');
  });
  qa('[data-pt-tab]').forEach((b) => b.addEventListener('click', () => {
    const tab = b.dataset.ptTab as Tab;
    setUrl(tab === 'free' ? {} : { tab });
    showDash(tab);
    say('');
  }));
  tabKeys(q('[data-pt-maintabs]'));
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('[data-pt-open], [data-pt-backlist], [data-pt-enrol]');
    if (!a || !root.contains(a) || (e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
    e.preventDefault();
    say('');
    if (a.dataset.ptOpen) return openCourse(a.dataset.ptOpen, true);
    if (a.hasAttribute('data-pt-backlist')) { setUrl({}, true); showDash('free'); return focusHeading(q('[data-pt-panel="free"]')); }
    if (a.dataset.ptEnrol) { setUrl({ enrol: a.dataset.ptEnrol }, true); return openEnrol(a.dataset.ptEnrol); }
  });
  qa<HTMLButtonElement>('[data-pt-done]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.ptDone!;
    if (!user) return;
    const done = !user.progress[id]?.d;
    b.disabled = true;
    try {
      const r = await api('progress', { course: id, done });
      if (r.status === 200) { user.progress = r.data.progress; renderDone(id); }
      else if (r.status === 401) { user = null; route(); }
    } catch { say(E.offline, 'error', true); }
    finally { b.disabled = false; }
  }));

  /* ------------------------------------------------------------ enrolment */
  const enrolForm = form('enrol');
  const enrolDone = q('[data-pt-enroldone]');
  function syncEnrol() {
    const fmt = val(enrolForm, 'format'), aud = val(enrolForm, 'audience');
    const group = !!aud && aud !== 'individual';
    q('[data-pt-groupfields]', enrolForm).hidden = !group;
    q('[data-pt-locfield]', enrolForm).hidden = fmt !== 'onsite';
    q('[data-pt-groupnote]', enrolForm).hidden = !(group || fmt === 'live' || fmt === 'onsite');
  }
  function openEnrol(id: string) {
    if (!user) return showAuth('login', fill(U.signedOutEnrol, { c: titleOf(D.advanced, id) }));
    if (dash.hidden || q('[data-pt-panel="advanced"]').hidden) showDash('advanced');
    enrolDone.hidden = true;
    enrolForm.hidden = false;
    clearErrors(enrolForm);
    const sel = q<HTMLSelectElement>('[name="course"]', enrolForm);
    if (D.advanced.some((c) => c.id === id)) sel.value = id;
    syncEnrol();
    focusHeading(enrolForm, enrolForm);
  }
  function closeEnrol() {
    enrolForm.hidden = true;
  }
  enrolForm.addEventListener('change', syncEnrol);
  q('[data-pt-enrolcancel]').addEventListener('click', () => { closeEnrol(); setUrl({ tab: 'advanced' }); focusHeading(q('[data-pt-panel="advanced"]')); });
  enrolForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = enrolForm;
    const v = { course: val(f, 'course'), format: val(f, 'format'), audience: val(f, 'audience'), org: val(f, 'org'), participants: Number(val(f, 'participants')) || 0, location: val(f, 'location'), phone: val(f, 'phone'), timing: val(f, 'timing'), notes: val(f, 'notes') };
    const fields: Record<string, string> = {};
    if (!v.course) fields.course = 'course';
    if (!v.format) fields.format = 'format';
    if (!v.audience) fields.audience = 'audience';
    const group = v.audience && v.audience !== 'individual';
    if (group && v.audience !== 'group' && v.org.length < 2) fields.org = 'org';
    if (group && v.participants < 2) fields.participants = 'participants';
    if (v.format === 'onsite' && v.location.length < 2) fields.location = 'location';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('enrol', v);
      if (r.status === 200) {
        user = r.data.user;
        f.reset();
        syncEnrol();
        f.hidden = true;
        q('[data-pt-enroldone-h]').textContent = E.enrolDoneH;
        q('[data-pt-enroldone-p]').textContent = `${fill(E.enrolDone, { ref: r.data.request.ref })}${r.data.mail ? ` ${E.enrolMail}` : ''}`;
        enrolDone.hidden = false;
        enrolDone.focus({ preventScroll: true });
        enrolDone.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        setUrl({ tab: 'advanced' });
        render();
        track('generate_lead', { form: 'course_enrol', course: v.course });
        return;
      }
      if (r.status === 401) { user = null; return route(); }
      if (r.data?.fields) return showErrors(f, r.data.fields);
      showErrors(f, {}, r.data?.error === 'busy' ? dictFor(f).busy : dictFor(f).server);
    });
  });

  /* ------------------------------------------------------------ account deletion */
  form('delete').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form('delete');
    const password = String(new FormData(f).get('password') ?? '');
    if (!password) return showErrors(f, { password: 'required' });
    if (!confirm(E.confirmDelete)) return;
    busy(f, async () => {
      const r = await api('delete', { password });
      if (r.status === 200) { user = null; f.reset(); setUrl({}); showAuth('login', U.deleted, 'ok'); return; }
      showErrors(f, r.data?.error === 'wrong' ? { password: 'wrong' } : {}, r.data?.error === 'wrong' ? '' : E.server);
    });
  });

  window.addEventListener('popstate', () => { say(''); route(); });

  /* ------------------------------------------------------------ start */
  async function start() {
    say(U.loading);
    try {
      const r = await api('me');
      user = r.status === 200 ? r.data.user ?? null : null;
      say('');
      route();
    } catch {
      hideAll();
      say(U.offline, 'error');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-secondary pt-retry';
      b.textContent = U.retry;
      b.addEventListener('click', () => { b.remove(); start(); });
      statusEl.after(b);
    }
  }
  start();
}
