/**
 * Push notifications for the Speranza Health mobile app (9 Dec 2026), through the Expo push service.
 * Only a short status line is sent (request reference, course title, new status): never health information.
 * Optional EXPO_ACCESS_TOKEN (if "enhanced push security" is turned on in the Expo account).
 */
const URL = 'https://exp.host/--/api/v2/push/send';
export const isPushToken = (t) => /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,80}\]$/.test(String(t || ''));

/** Sends one message to every token; returns the tokens Expo reports as no longer registered. */
export async function sendPush(tokens, { title, body, data }) {
  const list = (tokens || []).filter(isPushToken);
  if (!list.length) return [];
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
  const r = await fetch(URL, {
    method: 'POST', headers,
    body: JSON.stringify(list.map((to) => ({ to, title, body, data, sound: 'default', channelId: 'requests' }))),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`expo push ${r.status}`);
  const out = await r.json().catch(() => ({}));
  return (out.data || []).map((t, i) => (t?.details?.error === 'DeviceNotRegistered' ? list[i] : null)).filter(Boolean);
}
