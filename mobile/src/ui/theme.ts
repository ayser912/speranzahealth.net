/**
 * Palette A «زمرد ليلي / Emerald noir» — the website's tokens (src/styles/global.css), chosen by Aissar on 1 Dec 2026.
 * Text-safe emerald for links and buttons on light; vivid emerald for fills and icons; mint only on dark;
 * gold for detail (gold-ink for gold text on light).
 */
export const C = {
  noir: '#071A16',
  noir2: '#0E2A23',
  emerald: '#0A6B52',
  vivid: '#0B8F6C',
  mint: '#3CE6B4',
  gold: '#D4AF6A',
  goldInk: '#7A5A1C',
  goldSoft: '#F7EFDF',
  ivory: '#F4F7F6',
  white: '#FFFFFF',
  sage: '#DDF3EC',
  ink: '#0E1B18',
  muted: '#4A5B56',
  faint: '#7D8E89',
  line: '#DCE5E2',
  danger: '#B3261E',
  dangerSoft: '#FCEBEA',
  amber: '#8A5A00',
  amberSoft: '#FFF3D6',
  onDark: '#D9E6E2',
};

export const F = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };

/** Soft elevation for cards (iOS shadow + Android elevation). */
export const shadow = {
  shadowColor: '#071A16',
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;

export const statusLook: Record<string, { label: string; bg: string; fg: string }> = {
  new: { label: 'Received', bg: C.sage, fg: C.emerald },
  coordinating: { label: 'Being coordinated', bg: C.goldSoft, fg: C.goldInk },
  confirmed: { label: 'Confirmed', bg: '#D6F5E8', fg: '#075A44' },
  cancelled: { label: 'Cancelled', bg: '#ECEFEE', fg: C.muted },
};
