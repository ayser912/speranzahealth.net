/**
 * Course portal for healthcare professionals (speranzahealth.net/…/course-portal/, 1 Dec 2026).
 *
 * Accounts: name, username, email, profession, country and a password stored only as a scrypt hash.
 * Sign in with the email OR the username + password. The session is an HttpOnly cookie on this host
 * (`sp`, 30 days), sent by the main site's browser code with `credentials: 'include'` (same site).
 * Five wrong passwords lock that account for 15 minutes; sign-ups and failures are also limited per IP.
 *
 * Free courses: the account records which ones were opened and finished (progress).
 * Advanced (paid) courses: the account sends an enrolment request (format, for whom, participants…);
 * the team coordinates price and dates and sets the status in /admin/portal. Nothing is paid on the site.
 *
 * The course list is the site's own src/content/portal.ts, read from `${SITE_URL}/portal/courses.json`
 * (cached 5 minutes).
 *
 * Storage layout
 *   data/portal/users/<userId>.json        the account (+ short summaries of its requests)
 *   data/portal/emails/<sha256>.json       { id } one account per email (created exclusively)
 *   data/portal/usernames/<name>.json      { id } one account per username
 *   data/portal/requests/<reqId>.json      full enrolment request (admin view)
 *   data/portal/ip/<ipHash>.json           sign-up / failure counters for the last hour
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { readJson, writeJson, createJsonExclusive, listPaths, remove } from './store.js';
import { randomId, safeEqual, signToken, verifyToken, parseCookies, hashCode } from './auth.js';
import { sendMail, mailConfigured } from './mail.js';
import * as PM from './portal-mail.js';
import { sendPush, isPushToken } from './push.js';
import { forgetUser } from './chat.js';

export const SITE = (process.env.SITE_URL || 'https://speranzahealth.net').replace(/\/$/, '');
const scrypt = promisify(crypto.scrypt);
const SESSION_DAYS = 30;
const MAX_FAILS = 5;
const LOCK_MIN = 15;
const RESET_MIN = 60;
const now = () => new Date().toISOString();

/* ---------------- course list (from the site) ---------------- */
let cache = { at: 0, data: null };
export async function catalogue() {
  if (cache.data && Date.now() - cache.at < 5 * 60000) return cache.data;
  try {
    const r = await fetch(`${SITE}/portal/courses.json`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`courses.json ${r.status}`);
    cache = { at: Date.now(), data: await r.json() };
  } catch (e) {
    if (!cache.data) throw e;
  }
  return cache.data;
}
/** Course titles are English only (Aissar, 1 Dec 2026). */
const titleOf = (list, id) => list.find((c) => c.id === id)?.title || id;

/* ---------------- passwords ---------------- */
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(String(pw).normalize('NFKC'), salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
}
async function checkPassword(pw, stored) {
  const [kind, salt, hash] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const key = await scrypt(String(pw).normalize('NFKC'), Buffer.from(salt, 'base64url'), 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return safeEqual(key.toString('base64url'), hash);
}
/** Same work as a real check, so a missing account takes as long as a wrong password. */
const dummyHash = hashPassword('not-a-real-password-just-timing');

/* ---------------- validation ---------------- */
export const normEmail = (e) => String(e || '').trim().toLowerCase();
export const normUser = (u) => String(u || '').trim().toLowerCase();
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,24}$/i;
const USERNAME = /^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/;
const NAME = /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u;
const emailKey = (e) => crypto.createHash('sha256').update(normEmail(e)).digest('base64url');
/** Country: an ISO code from the sign-up list (stored upper-case, e.g. "JO"); free text is kept for older accounts. */
const normCountry = (c) => { const t = String(c ?? '').trim(); return /^[A-Za-z]{2}$/.test(t) ? t.toUpperCase() : t.slice(0, 60); };
const clip = (s, n) => String(s ?? '').trim().replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n);
function normPhone(raw) {
  let d = String(raw || '').replace(/[\s()-]/g, '').replace(/^\+/, '').replace(/^00/, '');
  if (!d) return '';
  if (!/^\d+$/.test(d)) return null;
  if (/^07\d{8}$/.test(d)) d = '962' + d.slice(1);
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/* ---------------- records ---------------- */
const userPath = (id) => `data/portal/users/${id}.json`;
export const getUser = (id) => (/^[A-Za-z0-9_-]{10,40}$/.test(String(id || '')) ? readJson(userPath(id)) : null);
export const saveUser = (u) => writeJson(userPath(u.id), { ...u, updatedAt: now() });
async function findUser(identifier) {
  const raw = String(identifier || '').trim();
  const idx = raw.includes('@') ? await readJson(`data/portal/emails/${emailKey(raw)}.json`)
    : USERNAME.test(normUser(raw)) ? await readJson(`data/portal/usernames/${normUser(raw)}.json`) : null;
  return idx?.id ? getUser(idx.id) : null;
}

/** What the account owner sees about themselves (never the password hash or counters). */
export function publicUser(u) {
  return {
    name: u.name, username: u.username, email: u.email, profession: u.profession, country: u.country,
    lang: u.lang, createdAt: u.createdAt, progress: u.progress || {}, avatarV: u.avatarV || null, chatBlocked: !!u.chatBlocked,
    requests: (u.requests || []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/* ---------------- sessions ---------------- */
const secure = () => (process.env.STORE === 'fs' ? '' : '; Secure');
/** The signed session: the website keeps it in the `sp` cookie, the mobile app as a Bearer token (9 Dec 2026). */
export const sessionToken = (u) => signToken({ p: u.id, v: u.sv || 1, exp: Date.now() + SESSION_DAYS * 86400000 });
export function sessionCookie(u) {
  return `sp=${encodeURIComponent(sessionToken(u))}; Path=/portal; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure()}`;
}
export const clearSession = () => `sp=; Path=/portal; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`;
/**
 * The signed-in account, or null. A password reset or deletion ends every older session (sv).
 * The mobile app (`app: true`) is identified only by its `Authorization: Bearer` token, never by the cookie.
 */
export async function currentUser(req, { app = false } = {}) {
  const raw = app ? (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') : parseCookies(req).sp;
  const s = verifyToken(raw);
  if (!s?.p) return null;
  const u = await getUser(s.p);
  if (!u || (u.sv || 1) !== s.v || !accountAllowed(u.email)) return null;
  return u;
}

/* ---------------- per-IP limits (last hour) ---------------- */
async function ipBucket(ipHash) {
  const b = (await readJson(`data/portal/ip/${ipHash}.json`)) || { reg: [], fail: [] };
  const hour = Date.now() - 3600000;
  b.reg = (b.reg || []).filter((t) => t > hour);
  b.fail = (b.fail || []).filter((t) => t > hour);
  return b;
}
const saveBucket = (ipHash, b) => writeJson(`data/portal/ip/${ipHash}.json`, b).catch(() => {});

/* ---------------- development lock (Aissar, 6 Dec 2026) ----------------
 * The portal is still being developed: new sign-ups are closed, and only the accounts listed here can sign up,
 * sign in, stay signed in or get a password-reset email. Other existing accounts are kept, not deleted; they just
 * cannot sign in until the portal opens. Entries are emailKey() values (SHA-256 of the lower-case email,
 * base64url), so no address is written in the code. To open the portal for everyone, set PORTAL_OPEN to true.
 * The site shows the matching notice on the sign-up screen (src/components/EduAuth.astro).
 */
// Local testing only (STORE=fs, never on the live server): PORTAL_DEV_OPEN=1 lets test accounts sign up.
export const PORTAL_OPEN = false || (process.env.STORE === 'fs' && process.env.PORTAL_DEV_OPEN === '1');
const ALLOWED = new Set([
  'XW6LvCLNEcsyI-gdPSB53bVCSWHk46HbchdppTURZWY', // Aissar (owner) — preparing the platform and the courses
]);
export const accountAllowed = (email) => PORTAL_OPEN || ALLOWED.has(emailKey(email));

/* ---------------- sign up / sign in ---------------- */
export async function register(body, { ipHash, lang }) {
  if (!accountAllowed(body.email)) return { error: 'closed' };
  const v = {
    name: clip(body.name, 80), username: normUser(body.username), email: normEmail(body.email),
    password: String(body.password || ''), profession: String(body.profession || ''), country: normCountry(body.country),
  };
  const errors = {};
  if (!NAME.test(v.name)) errors.name = 'name';
  if (!USERNAME.test(v.username)) errors.username = 'username';
  if (!EMAIL.test(v.email) || v.email.length > 120) errors.email = 'email';
  if (v.password.length < 8 || v.password.length > 128) errors.password = 'password';
  const cat = await catalogue().catch(() => null);
  if (!(cat?.professions ? v.profession in cat.professions : /^[a-z]{2,20}$/.test(v.profession))) errors.profession = 'profession';
  if (v.country.length < 2) errors.country = 'country';
  if (body.accept !== true && body.accept !== '1') errors.accept = 'accept';
  if (Object.keys(errors).length) return { error: 'invalid', fields: errors };

  const bucket = await ipBucket(ipHash);
  if (bucket.reg.length >= 5) return { error: 'busy' };

  const id = randomId(15);
  const ePath = `data/portal/emails/${emailKey(v.email)}.json`;
  const uPath = `data/portal/usernames/${v.username}.json`;
  try { await createJsonExclusive(ePath, { id }); } catch (e) { if (e.code === 'EEXIST') return { error: 'invalid', fields: { email: 'email-taken' } }; throw e; }
  try { await createJsonExclusive(uPath, { id }); } catch (e) {
    await remove(ePath);
    if (e.code === 'EEXIST') return { error: 'invalid', fields: { username: 'username-taken' } };
    throw e;
  }
  const u = {
    id, name: v.name, username: v.username, email: v.email, profession: v.profession, country: v.country,
    lang: lang === 'en' ? 'en' : 'ar', pw: await hashPassword(v.password), sv: 1, fails: 0, lockUntil: 0,
    progress: {}, requests: [], createdAt: now(), lastLoginAt: now(), ipHash,
  };
  await saveUser(u);
  bucket.reg.push(Date.now());
  await saveBucket(ipHash, bucket);
  // Welcome email (account details, never the password). A mail failure never blocks the sign-up.
  if (mailConfigured()) {
    const msg = PM.welcomeEmail({ lang: u.lang, name: u.name, username: u.username, email: u.email, freeCount: cat?.free?.length || 14 });
    await sendMail({ to: u.email, replyTo: cat?.platform?.support, ...msg }).catch((e) => console.error('portal welcome mail', e));
  }
  return { user: u };
}

export async function login(body, { ipHash }) {
  const bucket = await ipBucket(ipHash);
  if (bucket.fail.length >= 30) return { error: 'busy' };
  const u = await findUser(body.id);
  const password = String(body.password || '');
  if (!u) {
    await checkPassword(password, await dummyHash);
    bucket.fail.push(Date.now()); await saveBucket(ipHash, bucket);
    return { error: 'wrong' };
  }
  if (!accountAllowed(u.email)) { await checkPassword(password, await dummyHash); return { error: 'closed' }; }
  if ((u.lockUntil || 0) > Date.now()) return { error: 'locked', until: u.lockUntil };
  if (!(await checkPassword(password, u.pw))) {
    u.fails = (u.fails || 0) + 1;
    if (u.fails >= MAX_FAILS) { u.lockUntil = Date.now() + LOCK_MIN * 60000; u.fails = 0; }
    await saveUser(u);
    bucket.fail.push(Date.now()); await saveBucket(ipHash, bucket);
    return u.lockUntil > Date.now() ? { error: 'locked', until: u.lockUntil } : { error: 'wrong', left: MAX_FAILS - u.fails };
  }
  u.fails = 0; u.lockUntil = 0; u.lastLoginAt = now();
  await saveUser(u);
  return { user: u };
}

/* ---------------- password reset ---------------- */
const resetHash = (uid, token) => hashCode(`reset:${uid}`, token);
export const resetLink = (u, token, lang = u.lang) => `${SITE}/${lang === 'en' ? 'en' : 'ar'}/course-portal/?u=${encodeURIComponent(u.id)}&reset=${encodeURIComponent(token)}`;

/** Creates a reset token. `minutes` is 60 for the email link, longer when the admin sends the link by hand. */
export async function newReset(u, minutes = RESET_MIN) {
  const token = randomId(24);
  u.reset = { h: resetHash(u.id, token), exp: Date.now() + minutes * 60000, at: Date.now() };
  await saveUser(u);
  return token;
}

/** Always answers the same way, so the form never reveals whether an email has an account. */
export async function forgot(body, { lang }) {
  const email = normEmail(body.email);
  if (!EMAIL.test(email)) return { error: 'invalid', fields: { email: 'email' } };
  if (!mailConfigured()) return { ok: true, mail: false };
  const u = await findUser(email);
  if (u && accountAllowed(u.email) && !(u.reset && Date.now() - u.reset.at < 2 * 60000)) {
    const token = await newReset(u);
    const l = lang === 'en' ? 'en' : 'ar';
    const msg = PM.resetEmail({ lang: l, name: u.name, link: resetLink(u, token, l), minutes: RESET_MIN });
    const cat = await catalogue().catch(() => null);
    await sendMail({ to: u.email, replyTo: cat?.platform?.support, ...msg }).catch((e) => console.error('portal reset mail', e));
  }
  return { ok: true, mail: true };
}

export async function reset(body) {
  const u = await getUser(body.u);
  const token = String(body.t || '');
  if (!u || !accountAllowed(u.email) || !u.reset || u.reset.exp < Date.now() || !safeEqual(resetHash(u.id, token), u.reset.h)) return { error: 'link' };
  const password = String(body.password || '');
  if (password.length < 8 || password.length > 128) return { error: 'invalid', fields: { password: 'password' } };
  u.pw = await hashPassword(password);
  u.sv = (u.sv || 1) + 1;
  u.fails = 0; u.lockUntil = 0; delete u.reset; u.lastLoginAt = now();
  await saveUser(u);
  return { user: u };
}

/* ---------------- free-course progress ---------------- */
export async function progress(u, body) {
  const course = String(body.course || '');
  const cat = await catalogue();
  if (!cat.free.some((c) => c.id === course)) return { error: 'invalid' };
  u.progress = u.progress || {};
  const p = u.progress[course] || { s: now() };
  if (body.done === true) p.d = p.d || now();
  if (body.done === false) delete p.d;
  u.progress[course] = p;
  await saveUser(u);
  return { ok: true, progress: u.progress };
}

/* ---------------- enrolment requests (advanced courses) ---------------- */
const refChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRef = () => 'SP-' + Array.from({ length: 5 }, () => refChars[crypto.randomInt(refChars.length)]).join('');
export const STATUSES = ['new', 'coordinating', 'confirmed', 'cancelled'];

export async function enrol(u, body, { lang }) {
  const cat = await catalogue();
  const v = {
    course: String(body.course || ''), format: String(body.format || ''), audience: String(body.audience || ''),
    org: clip(body.org, 100), participants: parseInt(body.participants, 10) || 0, location: clip(body.location, 100),
    phone: normPhone(body.phone), timing: clip(body.timing, 160), notes: clip(body.notes, 600),
  };
  const errors = {};
  if (!cat.advanced.some((c) => c.id === v.course)) errors.course = 'course';
  if (!(v.format in cat.formats)) errors.format = 'format';
  if (!(v.audience in cat.audiences)) errors.audience = 'audience';
  const group = v.audience !== 'individual';
  if (group && v.audience !== 'group' && v.org.length < 2) errors.org = 'org';
  if (group && (v.participants < 2 || v.participants > 1000)) errors.participants = 'participants';
  if (v.format === 'onsite' && v.location.length < 2) errors.location = 'location';
  if (v.phone === null) errors.phone = 'phone';
  if (Object.keys(errors).length) return { error: 'invalid', fields: errors };

  const hour = Date.now() - 3600000;
  const open = (u.requests || []).filter((r) => r.status === 'new' || r.status === 'coordinating');
  if (open.length >= 10 || (u.requests || []).filter((r) => Date.parse(r.createdAt) > hour).length >= 5) return { error: 'busy' };

  const r = {
    id: randomId(12), ref: newRef(), userId: u.id, status: 'new', createdAt: now(), lang: lang === 'en' ? 'en' : 'ar',
    course: v.course, courseTitle: titleOf(cat.advanced, v.course), format: v.format, audience: v.audience,
    org: group ? v.org : '', participants: group ? v.participants : 1, location: v.location, phone: v.phone || '',
    timing: v.timing, notes: v.notes,
    who: { name: u.name, email: u.email, username: u.username, profession: u.profession, country: u.country },
  };
  await writeJson(`data/portal/requests/${r.id}.json`, r);
  u.requests = [...(u.requests || []), { id: r.id, ref: r.ref, course: r.course, format: r.format, audience: r.audience, participants: r.participants, status: r.status, createdAt: r.createdAt }];
  await saveUser(u);

  const emails = [];
  if (mailConfigured()) {
    // Internal team copy: the sending mailbox unless set otherwise (never published on the site).
    const team = process.env.PORTAL_NOTIFY_EMAIL || process.env.CONSULT_NOTIFY_EMAIL || process.env.SMTP_USER || cat.platform?.email;
    const msgUser = PM.requestEmail({ lang: r.lang, r, cat });
    const msgTeam = PM.teamEmail({ r, cat });
    emails.push({ type: 'client', ok: await sendMail({ to: u.email, replyTo: cat.platform?.support, ...msgUser }).catch(() => false) });
    if (team) emails.push({ type: 'team', ok: await sendMail({ to: team, replyTo: u.email, ...msgTeam }).catch(() => false) });
  }
  if (emails.length) { r.emails = emails; await writeJson(`data/portal/requests/${r.id}.json`, r); }
  return { ok: true, request: u.requests.at(-1), mail: mailConfigured() };
}

/* ---------------- mobile app notifications (9 Dec 2026) ----------------
 * The app registers its Expo push token after sign-in and removes it on sign-out. Up to 5 devices per account;
 * the tokens are kept on the account record only, and go with it when the account is deleted.
 */
export async function setPush(u, body) {
  const token = String(body?.token || '');
  if (!isPushToken(token)) return { error: 'invalid' };
  const list = (u.push || []).filter((t) => t !== token);
  u.push = body.on === false ? list : [token, ...list].slice(0, 5);
  await saveUser(u);
  return { ok: true };
}
const statusNames = { new: 'Received', coordinating: 'Being coordinated', confirmed: 'Confirmed', cancelled: 'Cancelled' };
async function notifyStatus(u, r) {
  if (!u.push?.length) return;
  const dead = await sendPush(u.push, {
    title: `Request ${r.ref}: ${statusNames[r.status] || r.status}`,
    body: `${r.courseTitle || 'Advanced course'}. Open the app to see your request.`,
    data: { screen: 'requests', ref: r.ref },
  }).catch((e) => { console.error('portal push', e); return []; });
  if (dead.length) { u.push = u.push.filter((t) => !dead.includes(t)); await saveUser(u); }
}

/** Admin: change a request's status; the account summary follows, and the client is emailed on confirm / cancel. */
export async function setStatus(reqId, status) {
  if (!STATUSES.includes(status)) return null;
  const r = await readJson(`data/portal/requests/${reqId}.json`);
  if (!r) return null;
  r.status = status; r.updatedAt = now();
  await writeJson(`data/portal/requests/${r.id}.json`, r);
  const u = await getUser(r.userId);
  if (u) {
    const s = (u.requests || []).find((x) => x.id === r.id);
    if (s) { s.status = status; await saveUser(u); }
    if (status !== 'new') await notifyStatus(u, r);
    if ((status === 'confirmed' || status === 'cancelled') && mailConfigured()) {
      const cat = await catalogue().catch(() => null);
      await sendMail({ to: u.email, replyTo: cat?.platform?.support, ...PM.statusEmail({ lang: r.lang, r, cat }) }).catch(() => false);
    }
  }
  return r;
}

/* ---------------- account deletion ---------------- */
export async function deleteAccount(u, body, { admin = false } = {}) {
  if (!admin && !(await checkPassword(String(body?.password || ''), u.pw))) return { error: 'wrong' };
  await forgetUser(u); // chat messages, chat photos, profile photo
  await remove([
    userPath(u.id),
    `data/portal/emails/${emailKey(u.email)}.json`,
    `data/portal/usernames/${u.username}.json`,
    ...(u.requests || []).map((r) => `data/portal/requests/${r.id}.json`),
  ]);
  return { ok: true };
}

/* ---------------- admin lists ---------------- */
const readAll = async (prefix) => (await Promise.all((await listPaths(prefix)).filter((p) => p.endsWith('.json')).map((p) => readJson(p)))).filter(Boolean);
export const allUsers = () => readAll('data/portal/users/');
export const allRequests = () => readAll('data/portal/requests/');
