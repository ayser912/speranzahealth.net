import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { inform } from './confirm';

/**
 * Picks a photo (camera or library), shrinks it on the phone and returns it as JPEG base64.
 * The server re-encodes it again and drops EXIF/GPS. Used for the profile photo and chat photos
 * (the wound report keeps its own picker: its photo never leaves the phone).
 */
export async function pickPhoto(opts: { camera: boolean; square?: boolean; max?: number }): Promise<{ base64: string; uri: string } | null> {
  const perm = opts.camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    inform(opts.camera ? 'Camera access is off' : 'Photo access is off', 'Allow access for Speranza Health in your phone settings, then try again.');
    return null;
  }
  const pick: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: !!opts.square, ...(opts.square ? { aspect: [1, 1] as [number, number] } : {}) };
  const r = opts.camera ? await ImagePicker.launchCameraAsync(pick) : await ImagePicker.launchImageLibraryAsync(pick);
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  const max = opts.max ?? 1600;
  const wide = (a.width || max) >= (a.height || max);
  const resize = Math.max(a.width || 0, a.height || 0) > max ? [{ resize: wide ? { width: max } : { height: max } }] : [];
  const out = await manipulateAsync(a.uri, resize, { compress: 0.78, format: SaveFormat.JPEG, base64: true });
  if (!out.base64) return null;
  return { base64: out.base64, uri: out.uri };
}
