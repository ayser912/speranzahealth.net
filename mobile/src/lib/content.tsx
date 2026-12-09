import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CONTENT_URL } from './config';
import { cache } from './storage';
import type { Content } from './types';
import fallback from '../content/fallback.json';

/**
 * Course and page content from the website (/portal/app.json). The app starts with the copy bundled at build time
 * (src/content/fallback.json), then the last downloaded copy, then fetches the live one, so it works offline and
 * every change on the website reaches the app without an update.
 */
const KEY = 'sp.content';
const Ctx = createContext<{ content: Content; refresh: () => Promise<void> } | null>(null);
const newer = (a: Content | null, b: Content) => !!a && a.version === b.version && a.generatedAt > b.generatedAt;

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(fallback as unknown as Content);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(CONTENT_URL, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!r.ok) return;
      const live = (await r.json()) as Content;
      if (!live?.free?.length || live.version !== (fallback as unknown as Content).version) return;
      setContent(live);
      cache.set(KEY, live);
    } catch { /* offline: keep what we have */ }
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await cache.get<Content>(KEY);
      if (newer(saved, fallback as unknown as Content)) setContent(saved!);
      refresh();
    })();
  }, [refresh]);

  const value = useMemo(() => ({ content, refresh }), [content, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useContent() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useContent outside ContentProvider');
  return v;
}
