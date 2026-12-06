/**
 * Browser code for the course portal (/…/course-portal/). Talks to the portal server in the gallery app
 * (src/content/portal.ts → portalApi). The session is an HttpOnly cookie on the server host, sent with
 * credentials: 'include'. Requests are text/plain JSON so no CORS preflight is needed.
 * Two message sets: `U` = sign-in screens (page language), `E` = signed-in area and courses (always English).
 *
 * Views (signed in): tabs home | free | advanced | requests | account, plus sub-views
 * course (a free course page, under "free") and enrol / enrolled (under "advanced").
 */
import { safeNext } from './pro-gate';
type Progress = Record<string, { s: string; d?: string }>;
type Req = { id: string; ref: string; course: string; format: string; audience: string; participants: number; status: string; createdAt: string };
type User = { name: string; username: string; email: string; profession: string; country: string; lang: string; createdAt: string; progress: Progress; requests: Req[] };
type Item = { id: string; title: string; desc?: string };
type Ui = Record<string, any> & { err: Record<string, Record<string, string>> };
type Data = {
  api: string; lang: 'ar' | 'en'; here: string; entry: string; ui: Ui; ue: Ui; free: Item[]; advanced: Item[];
  names: { formats: Record<string, string>; audiences: Record<string, string>; professions: Record<string, string>; countries: Record<string, string> };
  labels: { showPw: string; hidePw: string };
};
type AuthMode = 'login' | 'register' | 'forgot' | 'reset';
type Tab = 'home' | 'free' | 'advanced' | 'requests' | 'account';
type Panel = Tab | 'course' | 'enrol' | 'enrolled';
const TABS: Tab[] = ['home', 'free', 'advanced', 'requests', 'account'];
const USERNAME = /^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/;
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,24}$/i;
const NAME = /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const app = q('[data-pt-dash]');
  const authMsg = q('[data-pt-authmsg]');
  const form = (name: string) => q<HTMLFormElement>(`[data-pt-form="${name}"]`);
  const courses = qa('[data-pt-course]');
  const panels = qa('[data-pt-panel]');
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const titleOf = (list: Item[], id: string | null) => list.find((c) => c.id === id)?.title ?? '';
  const track = (name: string, params: Record<string, string> = {}) => (window as any).siteTrack?.(name, params);
  /** Dates appear only in the signed-in area, which is English. */
  const date = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  /** Country code → English name. Accounts made before the country list (free text like "jordan" or «الأردن»)
   *  are matched to the list by name; anything else is shown as typed, with a capital first letter. */
  const byName = new Map<string, string>();
  Object.entries(D.names.countries).forEach(([code, n]) => byName.set(n.toLowerCase(), code));
  qa<HTMLOptionElement>('#pr-country option').forEach((o) => { if (o.value) byName.set(o.text.trim().toLowerCase(), o.value); });
  const countryName = (c: string) => {
    const t = String(c || '').trim();
    const code = /^[A-Z]{2}$/.test(t) ? t : byName.get(t.toLowerCase());
    return code ? D.names.countries[code] ?? t : t.charAt(0).toUpperCase() + t.slice(1);
  };
  const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

  let user: User | null = null;
  let freshAccount = false;
  let filter = 'all';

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
  /** Status line at the top. `en` = the message belongs to the English signed-in area. */
  function say(msg = '', kind: 'info' | 'ok' | 'error' = 'info', en = false) {
    statusEl.textContent = msg;
    statusEl.dataset.kind = kind;
    statusEl.hidden = !msg;
    statusEl.lang = en ? 'en' : D.lang;
    if (en) statusEl.dir = 'ltr'; else statusEl.removeAttribute('dir');
  }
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
  function scrollToTop(target: HTMLElement) {
    const top = target.getBoundingClientRect().top + scrollY - 16;
    if (top < scrollY || top > scrollY + innerHeight * 0.4) scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function focusHeading(scope: HTMLElement, scroll: HTMLElement = scope) {
    const h = scope.querySelector<HTMLElement>('h2, h3');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    scrollToTop(scroll);
  }
  /** Messages for a form: English inside the signed-in area, page language on the sign-in screens. */
  const dictFor = (f: Element) => (app.contains(f) ? E : U);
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
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    try { return await fn(); }
    catch { showErrors(f, {}, dictFor(f).offline); return null; }
    finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
  }
  const val = (f: HTMLFormElement, name: string) => String(new FormData(f).get(name) ?? '').trim();

  /* ------------------------------------------------------------ tabs (keyboard as in the ARIA pattern) */
  function tabKeys(list: HTMLElement, vertical = false) {
    list.addEventListener('keydown', (e) => {
      const tabs = qa<HTMLButtonElement>('[role="tab"]', list).filter((t) => !t.hidden);
      const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
      if (i < 0) return;
      const rtl = getComputedStyle(list).direction === 'rtl';
      const fwd = vertical ? ['ArrowDown', 'ArrowRight'] : [rtl ? 'ArrowLeft' : 'ArrowRight'];
      const back = vertical ? ['ArrowUp', 'ArrowLeft'] : [rtl ? 'ArrowRight' : 'ArrowLeft'];
      const j = fwd.includes(e.key) ? (i + 1) % tabs.length : back.includes(e.key) ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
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
    app.hidden = true;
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
  /** Shows one panel of the signed-in area; the matching menu entry stays highlighted. */
  function showPanel(panel: Panel, courseId = '') {
    if (!user) return showAuth('login');
    hideAll();
    app.hidden = false;
    const tab: Tab = panel === 'course' ? 'free' : panel === 'enrol' || panel === 'enrolled' ? 'advanced' : panel;
    selectTab(q('[data-pt-maintabs]'), 'data-pt-tab', tab);
    panels.forEach((p) => { p.hidden = p.dataset.ptPanel !== panel; });
    if (panel !== 'course') { if (courseDlg?.open) courseDlg.close(); }
    if (advDlg?.open && panel !== 'advanced') advDlg.close();
    render();
  }
  function openTab(tab: Tab, push = false) {
    setUrl(tab === 'home' ? {} : { tab }, push);
    showPanel(tab);
    say('');
    focusHeading(q(`[data-pt-panel="${tab}"]`), app);
  }
  /** 6 Dec 2026 (Aissar item 2): every course opens in its own pop-up over the course list. */
  const courseDlg = q<HTMLDialogElement>('[data-pt-coursedlg]');
  const advDlg = q<HTMLDialogElement>('[data-pt-advdlg]');
  function openDialog(dlg: HTMLDialogElement, attr: string, id: string) {
    qa(`[${attr}]`, dlg).forEach((a) => { a.hidden = a.getAttribute(attr) !== id; });
    if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
    dlg.querySelector<HTMLElement>('.pt-dlg-body')?.scrollTo(0, 0);
    dlg.querySelector<HTMLElement>(`[${attr}="${id}"] h2, [${attr}="${id}"] h3`)?.focus?.();
  }
  [courseDlg, advDlg].forEach((dlg) => {
    if (!dlg) return;
    dlg.querySelector('[data-pt-dlgclose]')?.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => {
      const p = new URLSearchParams(location.search);
      if (dlg === courseDlg && p.get('course')) setUrl({ tab: 'free' });
      if (dlg === advDlg && p.get('course')) setUrl({ tab: 'advanced' });
    });
  });
  function openAdvanced(id: string, push = false) {
    if (!D.advanced.some((c) => c.id === id)) return openTab('advanced');
    setUrl({ tab: 'advanced', course: id }, push);
    if (!advDlg?.open) showPanel('advanced');
    openDialog(advDlg, 'data-pt-advcourse', id);
  }
  function openCourse(id: string, push = false) {
    const art = courses.find((c) => c.dataset.ptCourse === id);
    if (!art) return openTab('free');
    setUrl({ course: id }, push);
    if (!user) return showAuth('login', fill(U.signedOutCourse, { c: titleOf(D.free, id) }));
    if (!courseDlg.open) showPanel('free');
    openDialog(courseDlg, 'data-pt-course', id);
    if (!user.progress[id]) {
      user.progress[id] = { s: new Date().toISOString() };
      render();
      api('progress', { course: id }).then((r) => { if (r.status === 200 && user) { user.progress = r.data.progress; render(); } }).catch(() => {});
    }
  }

  /* ------------------------------------------------------------ rendering */
  const stateOf = (id: string) => (user?.progress[id]?.d ? 'done' : user?.progress[id] ? 'started' : 'none');
  const stateLabel = (st: string) => (st === 'done' ? E.done : st === 'started' ? E.started : E.notStarted);
  function render() {
    if (!user) return;
    const u = user;
    // identity
    qa('[data-pt-avatar]').forEach((a) => { a.textContent = initials(u.name); });
    q('[data-pt-name]').textContent = u.name;
    q('[data-pt-name2]').textContent = u.name;
    q('[data-pt-user2]').textContent = `@${u.username}`;
    q('[data-pt-sub]').textContent = [D.names.professions[u.profession] ?? u.profession, countryName(u.country)].filter(Boolean).join(' · ');
    q('[data-pt-hello]').textContent = fill(freshAccount ? E.helloNew : E.helloBack, { name: firstName(u.name) });
    // free courses
    const counts: Record<string, number> = { none: 0, started: 0, done: 0 };
    D.free.forEach((c) => { counts[stateOf(c.id)]++; });
    qa('[data-pt-free]').forEach((li) => {
      const st = stateOf(li.dataset.ptFree!);
      li.dataset.state = st;
      q('[data-pt-state]', li).textContent = stateLabel(st);
    });
    qa('[data-pt-cstate]').forEach((s) => { const st = stateOf(s.dataset.ptCstate!); s.textContent = stateLabel(st); s.dataset.state = st; });
    qa<HTMLButtonElement>('[data-pt-done]').forEach((b) => {
      const isDone = stateOf(b.dataset.ptDone!) === 'done';
      b.textContent = isDone ? E.markUndo : E.markDone;
      b.classList.toggle('btn-primary', !isDone);
      b.classList.toggle('btn-secondary', isDone);
      b.setAttribute('aria-pressed', String(isDone));
    });
    (['none', 'started', 'done'] as const).forEach((k) => { q(`[data-count="${k}"]`).textContent = String(counts[k]); });
    applyFilter();
    // overview
    const total = D.free.length;
    const ring = q('[data-pt-ring]');
    ring.style.setProperty('--p', String(Math.round((counts.done / total) * 100)));
    ring.setAttribute('aria-label', `${counts.done} of ${total} free courses completed`);
    q('[data-pt-ring-n]').textContent = String(counts.done);
    const reqs = u.requests || [];
    const open = reqs.filter((r) => r.status === 'new' || r.status === 'coordinating').length;
    q('[data-pt-stat="done"]').textContent = String(counts.done);
    q('[data-pt-stat="started"]').textContent = String(counts.started);
    q('[data-pt-stat="todo"]').textContent = String(counts.none);
    q('[data-pt-stat="open"]').textContent = String(open);
    renderContinue();
    // requests
    const count = q('[data-pt-reqcount]');
    count.textContent = String(reqs.length);
    count.hidden = !reqs.length;
    const list = q('[data-pt-reqlist]');
    list.replaceChildren();
    q('[data-pt-reqempty]').hidden = reqs.length > 0;
    for (const r of reqs) {
      const li = document.createElement('li');
      li.className = 'pt-req';
      const main = document.createElement('div');
      const h = document.createElement('strong');
      h.className = 'pt-req-title';
      h.textContent = titleOf(D.advanced, r.course) || r.course;
      const meta = document.createElement('span');
      meta.className = 'pt-req-meta';
      meta.textContent = [D.names.formats[r.format], D.names.audiences[r.audience], r.audience !== 'individual' ? `${E.participants}: ${r.participants}` : ''].filter(Boolean).join(' · ');
      const ref = document.createElement('span');
      ref.className = 'pt-req-ref';
      ref.textContent = `${E.reqRef} ${r.ref} · ${E.reqDate} ${date(r.createdAt)}`;
      main.append(h, meta, ref);
      const st = document.createElement('span');
      st.className = `pt-st pt-st-${r.status}`;
      st.textContent = E.status[r.status] ?? r.status;
      li.append(main, st);
      list.append(li);
    }
    // account
    const acc = q('[data-pt-acc]');
    acc.replaceChildren();
    const rows: Array<[string, string]> = [
      [E.accName, u.name], [E.accUser, u.username], [E.accEmail, u.email],
      [E.accProf, D.names.professions[u.profession] ?? u.profession], [E.accCountry, countryName(u.country)], [E.accSince, date(u.createdAt)],
    ];
    for (const [k, v] of rows) {
      const div = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      div.append(dt, dd);
      acc.append(div);
    }
  }
  function renderContinue() {
    const card = q<HTMLAnchorElement>('[data-pt-continue]');
    const started = D.free.find((c) => stateOf(c.id) === 'started');
    const next = started ?? D.free.find((c) => stateOf(c.id) === 'none');
    if (!next) {
      card.href = `${D.here}?tab=advanced`;
      card.dataset.ptTablink = 'advanced';
      delete card.dataset.ptOpen;
      q('[data-pt-cont-icon]').innerHTML = q('[data-pt-tab="advanced"] svg').outerHTML;
      q('[data-pt-cont-kicker]').textContent = '';
      q('[data-pt-cont-title]').textContent = E.allDoneH;
      q('[data-pt-cont-desc]').textContent = E.allDoneP;
      q('[data-pt-cont-go]').textContent = q('[data-pt-tab="advanced"] span').textContent ?? '';
      return;
    }
    const i = D.free.findIndex((c) => c.id === next.id);
    card.href = `${D.here}?course=${next.id}`;
    card.dataset.ptOpen = next.id;
    delete card.dataset.ptTablink;
    q('[data-pt-cont-icon]').innerHTML = q(`[data-pt-icon="${next.id}"]`).innerHTML;
    q('[data-pt-cont-kicker]').textContent = `Free course · ${i + 1} of ${D.free.length}`;
    q('[data-pt-cont-title]').textContent = next.title;
    q('[data-pt-cont-desc]').textContent = next.desc ?? '';
    q('[data-pt-cont-go]').textContent = started ? E.resume : E.start;
  }
  function applyFilter() {
    const term = (q<HTMLInputElement>('[data-pt-search]').value || '').trim().toLowerCase();
    let shown = 0;
    qa('[data-pt-free]').forEach((li) => {
      const ok = (filter === 'all' || li.dataset.state === filter) && (!term || (li.dataset.title || '').includes(term));
      li.hidden = !ok;
      if (ok) shown++;
    });
    q('[data-pt-noresults]').hidden = shown > 0;
    qa<HTMLButtonElement>('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  }

  /* ------------------------------------------------------------ routing */
  function route() {
    const p = new URLSearchParams(location.search);
    if (p.get('reset') && p.get('u')) return showAuth('reset');
    const course = p.get('course');
    const enrol = p.get('enrol');
    if (!user) {
      const msg = course ? fill(U.signedOutCourse, { c: titleOf(D.free, course) }) : enrol ? fill(U.signedOutEnrol, { c: titleOf(D.advanced, enrol) }) : '';
      const view = p.get('view');
      /* 6 Dec 2026 (Aissar item 7): signing in happens at the Education and training entrance (email + password);
         the portal keeps only account creation and the password screens. */
      if (view !== 'register' && view !== 'forgot') {
        location.replace(`${D.entry}?next=${encodeURIComponent(location.pathname + location.search)}#entry`);
        return;
      }
      return showAuth(view === 'register' ? 'register' : 'forgot', msg);
    }
    if (course && D.free.some((c) => c.id === course)) return openCourse(course);
    if (course && D.advanced.some((c) => c.id === course)) return openAdvanced(course);
    if (enrol !== null) return openEnrol(enrol);
    const tab = p.get('tab') as Tab;
    showPanel(TABS.includes(tab) ? tab : 'home');
  }
  function afterSignIn(msg: string) {
    const p = new URLSearchParams(location.search);
    const next = p.get('next');
    if (safeNext(next)) { location.href = safeNext(next); return; }
    p.delete('view');
    p.delete('next');
    setUrl(Object.fromEntries(p));
    route();
    say(msg, 'ok', true);
    scrollToTop(root);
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
    const labels = b.hasAttribute('data-en') ? { showPw: E.showPw, hidePw: E.hidePw } : D.labels;
    const label = show ? labels.hidePw : labels.showPw;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.setAttribute('aria-pressed', String(show));
    input.focus();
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
      if (r.status === 200) { user = r.data.user; freshAccount = false; f.reset(); clearErrors(f); return afterSignIn(''); }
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
    if (!v.country) fields.country = 'country';
    if (!v.accept) fields.accept = 'accept';
    if (Object.keys(fields).length) return showErrors(f, fields);
    busy(f, async () => {
      const r = await api('register', v);
      if (r.status === 200) { user = r.data.user; freshAccount = true; f.reset(); track('sign_up', { method: 'portal' }); return afterSignIn(E.welcome); }
      if (r.data?.fields) return showErrors(f, r.data.fields);
      showErrors(f, {}, r.data?.error === 'busy' ? U.busy : U.server);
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
      if (r.status === 200) { user = r.data.user; freshAccount = false; f.reset(); setUrl({}); return afterSignIn(E.resetDone); }
      if (r.data?.error === 'link') { setUrl({}); showAuth('forgot', U.resetBad, 'error'); return; }
      showErrors(f, r.data?.fields || {}, r.data?.fields ? '' : U.server);
    });
  });

  /* ------------------------------------------------------------ signed-in area */
  q('[data-pt-logout]').addEventListener('click', async () => {
    try { await api('logout', {}); } catch { /* the cookie expires anyway */ }
    user = null;
    location.href = D.entry;
  });
  qa('[data-pt-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.ptTab as Tab)));
  tabKeys(q('[data-pt-maintabs]'), true);
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('[data-pt-open], [data-pt-tablink], [data-pt-enrol], [data-pt-adv], a[href^="#adv-"]');
    if (!a || !root.contains(a) || (e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
    e.preventDefault();
    say('');
    if (a.dataset.ptOpen) return openCourse(a.dataset.ptOpen, true);
    if (a.dataset.ptAdv) return openAdvanced(a.dataset.ptAdv, true);
    if (a.getAttribute('href')?.startsWith('#adv-')) return openAdvanced(a.getAttribute('href')!.slice(5), true);
    if (a.dataset.ptTablink) return openTab(a.dataset.ptTablink as Tab, true);
    if (a.dataset.ptEnrol) { if (advDlg?.open) advDlg.close(); setUrl({ enrol: a.dataset.ptEnrol }, true); return openEnrol(a.dataset.ptEnrol); }
  });
  q('[data-pt-filters]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-filter]');
    if (!b) return;
    filter = b.dataset.filter!;
    applyFilter();
  });
  q('[data-pt-search]').addEventListener('input', applyFilter);
  qa<HTMLButtonElement>('[data-pt-done]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.ptDone!;
    if (!user) return;
    const done = stateOf(id) !== 'done';
    b.disabled = true;
    try {
      const r = await api('progress', { course: id, done });
      if (r.status === 200) { user.progress = r.data.progress; render(); }
      else if (r.status === 401) { user = null; route(); }
    } catch { say(E.offline, 'error', true); }
    finally { b.disabled = false; }
  }));

  /* ------------------------------------------------------------ enrolment */
  const enrolForm = form('enrol');
  function syncEnrol() {
    const fmt = val(enrolForm, 'format'), aud = val(enrolForm, 'audience');
    const group = !!aud && aud !== 'individual';
    q('[data-pt-groupfields]', enrolForm).hidden = !group;
    q('[data-pt-locfield]', enrolForm).hidden = fmt !== 'onsite';
    q('[data-pt-groupnote]', enrolForm).hidden = !(group || fmt === 'live' || fmt === 'onsite');
    q('[data-pt-sum="course"]').textContent = titleOf(D.advanced, val(enrolForm, 'course')) || '—';
    q('[data-pt-sum="format"]').textContent = D.names.formats[fmt] ?? '—';
    q('[data-pt-sum="audience"]').textContent = D.names.audiences[aud] ?? '—';
    q('[data-pt-sum-row="participants"]').hidden = !group;
    q('[data-pt-sum="participants"]').textContent = val(enrolForm, 'participants') || '—';
  }
  function openEnrol(id: string) {
    if (!user) return showAuth('login', fill(U.signedOutEnrol, { c: titleOf(D.advanced, id) }));
    showPanel('enrol');
    clearErrors(enrolForm);
    const sel = q<HTMLSelectElement>('[name="course"]', enrolForm);
    if (D.advanced.some((c) => c.id === id)) sel.value = id;
    syncEnrol();
    focusHeading(q('[data-pt-panel="enrol"]'), app);
  }
  enrolForm.addEventListener('change', syncEnrol);
  enrolForm.addEventListener('input', syncEnrol);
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
        q('[data-pt-success-p]').textContent = `${fill(E.enrolRef, { ref: r.data.request.ref })}${r.data.mail ? ` ${E.enrolMail}` : ''}`;
        setUrl({ tab: 'advanced' });
        showPanel('enrolled');
        q('[data-pt-success]').focus({ preventScroll: true });
        scrollToTop(app);
        track('generate_lead', { form: 'course_enrol', course: v.course });
        return;
      }
      if (r.status === 401) { user = null; return route(); }
      if (r.data?.fields) return showErrors(f, r.data.fields);
      showErrors(f, {}, r.data?.error === 'busy' ? E.busy : E.server);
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
      if (r.status === 200) { user = null; f.reset(); setUrl({}); showAuth('login', U.deleted, 'ok'); scrollToTop(root); return; }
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
