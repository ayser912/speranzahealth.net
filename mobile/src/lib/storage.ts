import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The session token lives in the phone's secure storage (Keychain / Keystore).
 * The web preview (testing only) has no secure storage, so it falls back to localStorage there.
 */
const web = Platform.OS === 'web';
export const secure = {
  get: (k: string) => (web ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (web ? Promise.resolve(globalThis.localStorage?.setItem(k, v)) : SecureStore.setItemAsync(k, v)),
  del: (k: string) => (web ? Promise.resolve(globalThis.localStorage?.removeItem(k)) : SecureStore.deleteItemAsync(k)),
};

/** Non-secret cache (course content, last known account summary for offline use). */
export const cache = {
  async get<T>(k: string): Promise<T | null> {
    try { const v = await AsyncStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
  },
  set: (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {}),
  del: (k: string) => AsyncStorage.removeItem(k).catch(() => {}),
};
