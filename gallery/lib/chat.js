/**
 * Wound-care community chat rooms (mobile app, Aissar 14 Dec 2026) and profile photos.
 *
 * Who: any signed-in portal account (PORTAL_OPEN / ALLOWED still decide who has an account).
 * What: text and photos. Photos are re-encoded (EXIF/GPS dropped, max 1600 px) and kept private;
 * the app gets short-lived signed links. The app warns before a photo is sent: no faces, names,
 * dates, record numbers or anything else that identifies a patient.
 * Moderation: any member can report a message; /admin/chat lists reports, deletes messages and
 * blocks an account from the chat (u.chatBlocked). A member can delete their own messages.
 *
 * Storage
 *   - With SUPABASE_URL + SUPABASE_SERVICE_KEY: table public.chat_messages in Supabase (see
 *     gallery/supabase/chat.sql; RLS on and no policies, so only this server can read or write it).
 *   - Otherwise (local tests, or before Supabase is connected): JSON records in the private store,
 *     data/chat/<room>/<createdAt>-<id>.json.
 *   - Photos and avatars always live in the private store: media/chat/<id>.jpg, media/portal/avatars/<userId>.jpg.
 */
import sharp from 'sharp';
import { readJson, writeJson, putFile, readFile, listPaths, remove } from './store.js';
import { randomId, signToken, verifyToken } from './auth.js';

export const ROOMS = [
  { id: 'general', title: 'General discussion', desc: 'Introductions, questions and anything about wound care.', icon: 'chat' },
  { id: 'updates', title: 'Latest updates and research', desc: 'New studies, guidelines and products worth knowing.', icon: 'book' },
  { id: 'cases', title: 'Case discussion', desc: 'De-identified cases only: no faces, names, dates or record numbers.', icon: 'image' },
  { id: 'diabetic-foot', title: 'Diabetic foot', desc: 'Offloading, infection, vascular assessment, prevention.', icon: 'foot' },
  { id: 'pressure', title: 'Pressure injuries', desc: 'Staging, prevention, support surfaces.', icon: 'bed' },
  { id: 'dressings', title: 'Dressings and products', desc: 'Choosing and using dressings and devices.', icon: 'bandage' },
  { id: 'exam-prep', title: 'Certification and exam prep', desc: 'CWS®, CWCA®, CWSP® study and tips. Independent of ABWM.', icon: 'award' },
];
const roomIds = new Set(ROOMS.map((r) => r.id));
export const isRoom = (id) => roomIds.has(String(id || ''));

const MAX_TEXT = 2000;
const PAGE = 40;
const PER_MINUTE = 12;
const ID = /^[A-Za-z0-9_-]{8,40}$/;
const now = () => new Date().toISOString();

/* ---------------- signed media links ---------------- */
// Links last 7 days, rounded to the day so the same picture keeps the same URL (phones can cache it).
function mediaToken(kind, id) {
  const day = 86400000;
  const exp = (Math.floor(Date.now() / day) + 8) * day;
  return signToken({ m: `${kind}:${id}`, exp });
}
export const mediaUrl = (base, kind, id, v = '') => `${base}/portal/api/media/${kind}/${id}${v ? `/${v}` : ''}?t=${encodeURIComponent(mediaToken(kind, id))}`;
export function mediaAllowed(kind, id, t) {
  const p = verifyToken(String(t || ''));
  return !!p && p.m === `${kind}:${id}`;
}
export async function mediaFile(kind, id) {
  if (!ID.test(id)) return null;
  if (kind === 'a') return readFile(`media/portal/avatars/${id}.jpg`);
  if (kind === 'c') return readFile(`media/chat/${id}.jpg`);
  return null;
}

/* ---------------- images ---------------- */
function decode(b64) {
  const s = String(b64 || '').replace(/^data:image\/[a-z+]+;base64,/i, '');
  if (!s || s.length > 6_000_000 || !/^[A-Za-z0-9+/=\s]+$/.test(s)) return null;
  return Buffer.from(s, 'base64');
}
async function reencode(buf, { square = false, max = 1600 } = {}) {
  try {
    const img = sharp(buf, { failOn: 'error', limitInputPixels: 60_000_000 }).rotate();
    const out = square ? img.resize(512, 512, { fit: 'cover' }) : img.resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true });
    return await out.jpeg({ quality: 82, mozjpeg: true }).toBuffer(); // metadata (EXIF/GPS) is never copied
  } catch { return null; }
}

/** Profile photo: { image: base64 } sets it, { remove: true } removes it. Returns the new avatar version. */
export async function setAvatar(u, body, saveUser) {
  if (body?.remove) {
    await remove(`media/portal/avatars/${u.id}.jpg`).catch(() => {});
    await saveUser({ ...u, avatarV: null });
    return { ok: true, avatarV: null };
  }
  const raw = decode(body?.image);
  if (!raw) return { error: 'invalid' };
  const jpg = await reencode(raw, { square: true });
  if (!jpg) return { error: 'image' };
  await putFile(`media/portal/avatars/${u.id}.jpg`, jpg, 'image/jpeg');
  const avatarV = Date.now().toString(36);
  await saveUser({ ...u, avatarV });
  return { ok: true, avatarV };
}
export const avatarUrl = (base, u) => (u?.avatarV ? mediaUrl(base, 'a', u.id, u.avatarV) : null);

/* ---------------- storage backends ---------------- */
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || '';
export const usesSupabase = () => !!(SB_URL && SB_KEY);

async function sb(path, { method = 'GET', body, prefer } = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    method,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`supabase ${r.status} ${(await r.text()).slice(0, 200)}`);
  const out = await r.text(); // inserts with return=minimal answer 201 with an empty body
  return out ? JSON.parse(out) : null;
}
const fromRow = (r) => ({ id: r.id, room: r.room, userId: r.user_id, name: r.name, username: r.username, profession: r.profession, avatarV: r.avatar_v, text: r.text, photo: r.photo, createdAt: r.created_at, reports: r.reports || [] });
const toRow = (m) => ({ id: m.id, room: m.room, user_id: m.userId, name: m.name, username: m.username, profession: m.profession, avatar_v: m.avatarV, text: m.text, photo: m.photo, created_at: m.createdAt, reports: m.reports || [] });

const fsPath = (m) => `data/chat/${m.room}/${m.createdAt.replace(/[:.]/g, '-')}-${m.id}.json`;
async function fsAll(room) {
  const paths = await listPaths(room ? `data/chat/${room}/` : 'data/chat/');
  return paths.filter((p) => p.endsWith('.json'));
}
async function fsRead(paths) { return (await Promise.all(paths.map((p) => readJson(p)))).filter(Boolean); }

const db = {
  async insert(m) { if (usesSupabase()) await sb('chat_messages', { method: 'POST', body: toRow(m), prefer: 'return=minimal' }); else await writeJson(fsPath(m), m); },
  /** Newest first. */
  async page(room, { before, after, limit = PAGE }) {
    if (usesSupabase()) {
      let q = `chat_messages?room=eq.${room}&order=created_at.desc&limit=${limit}`;
      if (before) q += `&created_at=lt.${encodeURIComponent(before)}`;
      if (after) q += `&created_at=gt.${encodeURIComponent(after)}`;
      return (await sb(q)).map(fromRow);
    }
    let paths = (await fsAll(room)).sort().reverse(); // names start with the time
    const key = (iso) => iso.replace(/[:.]/g, '-');
    const ts = (p) => p.split('/').pop().slice(0, 24); // ISO time, same length for every message
    if (before) paths = paths.filter((p) => ts(p) < key(before));
    if (after) paths = paths.filter((p) => ts(p) > key(after));
    return fsRead(paths.slice(0, limit));
  },
  async get(id) {
    if (!ID.test(id)) return null;
    if (usesSupabase()) { const r = await sb(`chat_messages?id=eq.${id}&limit=1`); return r[0] ? fromRow(r[0]) : null; }
    const p = (await fsAll()).find((x) => x.endsWith(`-${id}.json`));
    return p ? readJson(p) : null;
  },
  async update(m) { if (usesSupabase()) await sb(`chat_messages?id=eq.${m.id}`, { method: 'PATCH', body: { reports: m.reports || [] }, prefer: 'return=minimal' }); else await writeJson(fsPath(m), m); },
  async del(m) {
    if (m.photo) await remove(`media/chat/${m.photo}.jpg`).catch(() => {});
    if (usesSupabase()) await sb(`chat_messages?id=eq.${m.id}`, { method: 'DELETE', prefer: 'return=minimal' }); else await remove(fsPath(m));
  },
  async byUser(userId, sinceIso) {
    if (usesSupabase()) return (await sb(`chat_messages?user_id=eq.${userId}${sinceIso ? `&created_at=gt.${encodeURIComponent(sinceIso)}` : ''}&select=id,room,photo,created_at`)).map((r) => ({ id: r.id, room: r.room, photo: r.photo, createdAt: r.created_at }));
    const all = await fsRead(await fsAll());
    return all.filter((m) => m.userId === userId && (!sinceIso || m.createdAt > sinceIso));
  },
  async latest(room) { return (await db.page(room, { limit: 1 }))[0] || null; },
  async reported() {
    if (usesSupabase()) return (await sb('chat_messages?reports=neq.%5B%5D&order=created_at.desc&limit=200')).map(fromRow).filter((m) => m.reports.length);
    return (await fsRead(await fsAll())).filter((m) => (m.reports || []).length).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async recent(limit = 100) {
    if (usesSupabase()) return (await sb(`chat_messages?order=created_at.desc&limit=${limit}`)).map(fromRow);
    return (await fsRead(await fsAll())).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  },
};

/* ---------------- what the app sees ---------------- */
function view(m, me, base) {
  return {
    id: m.id, room: m.room, mine: m.userId === me.id, name: m.name, username: m.username, profession: m.profession,
    avatar: m.avatarV ? mediaUrl(base, 'a', m.userId, m.avatarV) : null,
    text: m.text || '', photo: m.photo ? mediaUrl(base, 'c', m.photo) : null, createdAt: m.createdAt,
    reported: (m.reports || []).some((r) => r.by === me.id),
  };
}

export async function rooms() {
  const last = await Promise.all(ROOMS.map((r) => db.latest(r.id).catch(() => null)));
  return { rooms: ROOMS.map((r, i) => ({ ...r, last: last[i] ? { name: last[i].name, text: last[i].text || (last[i].photo ? 'Photo' : ''), at: last[i].createdAt } : null })) };
}

export async function messages(me, room, { before, after } = {}, base) {
  if (!isRoom(room)) return { error: 'invalid' };
  const iso = (v) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : undefined);
  const list = await db.page(room, { before: iso(before), after: iso(after) });
  return { messages: list.map((m) => view(m, me, base)), more: !after && list.length === PAGE };
}

export async function post(me, room, body, base) {
  if (!isRoom(room)) return { error: 'invalid' };
  if (me.chatBlocked) return { error: 'blocked' };
  const text = String(body?.text || '').replace(/\r\n/g, '\n').trim().slice(0, MAX_TEXT);
  let photo = null;
  if (body?.image) {
    if (body.privacy !== true) return { error: 'privacy' };
    const raw = decode(body.image);
    const jpg = raw && (await reencode(raw));
    if (!jpg) return { error: 'image' };
    photo = randomId(12);
    await putFile(`media/chat/${photo}.jpg`, jpg, 'image/jpeg');
  }
  if (!text && !photo) return { error: 'invalid' };
  const recent = await db.byUser(me.id, new Date(Date.now() - 60000).toISOString());
  if (recent.length >= PER_MINUTE) { if (photo) await remove(`media/chat/${photo}.jpg`).catch(() => {}); return { error: 'busy' }; }
  const m = { id: randomId(12), room, userId: me.id, name: me.name, username: me.username, profession: me.profession, avatarV: me.avatarV || null, text, photo, createdAt: now(), reports: [] };
  await db.insert(m);
  return { message: view(m, me, base) };
}

export async function deleteMessage(me, id, { admin = false } = {}) {
  const m = await db.get(String(id || ''));
  if (!m) return { ok: true };
  if (!admin && m.userId !== me?.id) return { error: 'forbidden' };
  await db.del(m);
  return { ok: true };
}

export async function report(me, id, reason) {
  const m = await db.get(String(id || ''));
  if (!m) return { error: 'invalid' };
  if (m.userId === me.id) return { ok: true };
  const reports = (m.reports || []).filter((r) => r.by !== me.id);
  reports.push({ by: me.id, name: me.name, reason: String(reason || '').slice(0, 300), at: now() });
  await db.update({ ...m, reports });
  return { ok: true };
}

export async function dismissReports(id) {
  const m = await db.get(String(id || ''));
  if (m) await db.update({ ...m, reports: [] });
}

/** Account deleted: its messages, photos and profile photo go too. */
export async function forgetUser(u) {
  const mine = await db.byUser(u.id);
  for (const m of mine) {
    if (m.photo) await remove(`media/chat/${m.photo}.jpg`).catch(() => {});
    if (usesSupabase()) await sb(`chat_messages?id=eq.${m.id}`, { method: 'DELETE', prefer: 'return=minimal' });
    else await remove(fsPath({ ...m, room: m.room, createdAt: m.createdAt }));
  }
  await remove(`media/portal/avatars/${u.id}.jpg`).catch(() => {});
}

export const adminLists = async () => ({ reported: await db.reported(), recent: await db.recent(100) });
