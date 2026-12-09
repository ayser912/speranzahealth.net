import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { api } from './api';
import { cache } from './storage';

/**
 * Notifications when the status of an advanced-course request changes (sent by the portal server through Expo).
 * Needs a real phone, an app build (not Expo Go) and the Expo project id (`eas init` writes it into app.json).
 * Only a short status line is sent: request reference, course title, new status.
 */
const KEY = 'sp.push';
const projectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

export const pushSupported = () => Platform.OS !== 'web' && Device.isDevice && !!projectId();

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function deviceToken(ask: boolean): Promise<string | null> {
  if (!pushSupported()) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('requests', { name: 'Course requests', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && ask && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return null;
  const t = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
  return t.data;
}

/** Registers this phone for the account. `ask` shows the permission prompt if needed. Returns whether it is on. */
export async function registerPush(session: string, ask: boolean): Promise<boolean> {
  try {
    const t = await deviceToken(ask);
    if (!t) return false;
    const r = await api('push', { body: { token: t, on: true }, token: session });
    if (r.ok) await cache.set(KEY, { token: t, on: true });
    return r.ok;
  } catch { return false; }
}

export async function unregisterPush(session: string): Promise<void> {
  const saved = await cache.get<{ token: string; on: boolean }>(KEY);
  if (!saved?.token) return;
  await api('push', { body: { token: saved.token, on: false }, token: session });
  await cache.set(KEY, { token: saved.token, on: false });
}

export async function pushEnabled(): Promise<boolean> {
  const saved = await cache.get<{ token: string; on: boolean }>(KEY);
  if (!saved?.on || !pushSupported()) return false;
  return (await Notifications.getPermissionsAsync()).granted;
}
