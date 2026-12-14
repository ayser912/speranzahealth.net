import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, type ApiResult } from './api';
import { cache, secure } from './storage';
import { unregisterPush } from './push';
import type { User } from './types';

/**
 * The signed-in account. Same accounts as the website's «بوابة التعليم والتدريب»: email or username + password.
 * The session token (30 days, renewed each time the app opens) is kept in secure storage; the last account summary
 * is cached so the app still opens offline.
 */
const TOKEN = 'sp.token';
const USER = 'sp.user';

type Result = ApiResult & { message?: string };
interface Auth {
  ready: boolean;
  user: User | null;
  token: string | null;
  /** sign-ups open on the server (false while the platform is in development) */
  open: boolean | null;
  mail: boolean;
  signIn(id: string, password: string): Promise<Result>;
  signUp(fields: Record<string, unknown>): Promise<Result>;
  forgot(email: string): Promise<Result>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
  setProgress(course: string, done?: boolean): Promise<Result>;
  enrol(fields: Record<string, unknown>): Promise<Result>;
  deleteAccount(password: string): Promise<Result>;
  /** base64 JPEG sets the profile photo, null removes it */
  setAvatar(image: string | null): Promise<Result>;
}
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [mail, setMail] = useState(true);
  const tokenRef = useRef<string | null>(null);

  const keep = useCallback(async (u: User | null, t?: string | null) => {
    setUser(u);
    if (u) cache.set(USER, u); else cache.del(USER);
    if (t !== undefined) {
      tokenRef.current = t;
      setToken(t);
      if (t) await secure.set(TOKEN, t); else await secure.del(TOKEN);
    }
  }, []);

  const clear = useCallback(async () => { await keep(null, null); }, [keep]);

  /** Applies a signed-in answer ({ user, token }). */
  const accept = useCallback(async (r: ApiResult) => {
    if (r.ok && r.data.user) await keep(r.data.user, r.data.token ?? tokenRef.current);
    return r;
  }, [keep]);

  const refresh = useCallback(async () => {
    const t = tokenRef.current;
    if (!t) return;
    const r = await api('me', { token: t });
    if (r.status === 0) return; // offline: keep the cached account
    if (r.ok && r.data.user) { setMail(r.data.mail !== false); await keep(r.data.user, r.data.token ?? t); }
    else await clear();
  }, [keep, clear]);

  useEffect(() => {
    (async () => {
      api('status').then((r) => { if (r.ok) { setOpen(r.data.open === true); setMail(r.data.mail !== false); } });
      const t = await secure.get(TOKEN);
      if (t) {
        tokenRef.current = t;
        setToken(t);
        const cached = await cache.get<User>(USER);
        if (cached) setUser(cached);
        await refresh();
      }
      setReady(true);
    })();
  }, [refresh]);

  const value = useMemo<Auth>(() => ({
    ready, user, token, open, mail,
    signIn: async (id, password) => accept(await api('login', { body: { id: id.trim(), password } })),
    signUp: async (fields) => accept(await api('register', { body: fields })),
    forgot: (email) => api('forgot', { body: { email: email.trim() } }),
    signOut: async () => {
      const t = tokenRef.current;
      if (t) { await unregisterPush(t).catch(() => {}); api('logout', { body: {}, token: t }); }
      await clear();
    },
    refresh,
    setProgress: async (course, done) => {
      const r = await api('progress', { body: { course, ...(done === undefined ? {} : { done }) }, token: tokenRef.current });
      if (r.ok && r.data.progress && user) await keep({ ...user, progress: r.data.progress });
      if (r.status === 401) await clear();
      return r;
    },
    enrol: async (fields) => {
      const r = await api('enrol', { body: fields, token: tokenRef.current });
      if (r.status === 401) await clear(); else await accept(r);
      return r;
    },
    setAvatar: async (image) => {
      const r = await api('avatar', { body: image ? { image } : { remove: true }, token: tokenRef.current });
      if (r.status === 401) await clear(); else await accept(r);
      return r;
    },
    deleteAccount: async (password) => {
      const t = tokenRef.current;
      if (t) await unregisterPush(t).catch(() => {});
      const r = await api('delete', { body: { password }, token: t });
      if (r.ok) await clear();
      return r;
    },
  }), [ready, user, token, open, mail, accept, refresh, clear, keep]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
