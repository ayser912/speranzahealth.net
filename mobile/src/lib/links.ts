import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ReadLink } from './types';

/** Reading links: pages the app has natively open inside the app; the rest open the website in the in-app browser. */
export function openReading(r: ReadLink) {
  if (r.screen === 'report') return router.navigate('/report');
  if (r.screen === 'videos') return router.navigate('/videos');
  if (r.screen === 'abwm') return router.push('/abwm');
  if (r.screen === 'community') return router.push('/community');
  return openWeb(r.url);
}
export const openWeb = (url: string) => WebBrowser.openBrowserAsync(url, { controlsColor: '#0A6B52', toolbarColor: '#F4F7F6' }).catch(() => {});
