import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle, FlatList,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C, F, R, shadow } from './theme';
import { iconPaths } from './icon-paths';
import { logoHorizontal, logoMark } from './logo-svg';

/* ------------------------------------------------------------------ text */
type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'lead' | 'small' | 'caption' | 'eyebrow' | 'label';
const T: Record<Variant, TextStyle> = {
  display: { fontFamily: F.bold, fontSize: 30, lineHeight: 36, color: C.noir, letterSpacing: -0.4 },
  h1: { fontFamily: F.bold, fontSize: 25, lineHeight: 31, color: C.noir, letterSpacing: -0.3 },
  h2: { fontFamily: F.semi, fontSize: 19, lineHeight: 25, color: C.noir },
  h3: { fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: C.noir },
  lead: { fontFamily: F.regular, fontSize: 16.5, lineHeight: 25, color: C.muted },
  body: { fontFamily: F.regular, fontSize: 15.5, lineHeight: 23, color: C.ink },
  small: { fontFamily: F.regular, fontSize: 13.5, lineHeight: 19, color: C.muted },
  caption: { fontFamily: F.medium, fontSize: 12, lineHeight: 16, color: C.faint },
  eyebrow: { fontFamily: F.semi, fontSize: 11.5, lineHeight: 15, color: C.emerald, letterSpacing: 1.1, textTransform: 'uppercase' },
  label: { fontFamily: F.semi, fontSize: 14, lineHeight: 19, color: C.ink },
};
export function Txt({ v = 'body', color, style, ...p }: TextProps & { v?: Variant; color?: string }) {
  return <Text {...p} style={[T[v], color ? { color } : null, style]} />;
}

/* ------------------------------------------------------------------ icons and logo */
export function Icon({ name, size = 22, color = C.emerald, width = 1.7 }: { name: string; size?: number; color?: string; width?: number }) {
  const d = iconPaths[name] ?? iconPaths.bandage;
  const xml = `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" color="${color}">${d.replace(/currentColor/g, color)}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}
/** Horizontal logo (original colours); `light` redraws the green parts in ivory for dark backgrounds. */
export function Logo({ width = 170, light = false }: { width?: number; light?: boolean }) {
  const xml = light ? logoHorizontal.replace(/#064f3d/gi, '#F4F7F6') : logoHorizontal;
  return <SvgXml xml={xml} width={width} height={(width * 293.4) / 1198.7} />;
}
export function Mark({ size = 44 }: { size?: number }) {
  return <SvgXml xml={logoMark} width={size} height={size} />;
}
/** Icon in a soft rounded tile. */
export function IconTile({ name, tone = 'sage', size = 44 }: { name: string; tone?: 'sage' | 'gold' | 'dark'; size?: number }) {
  const bg = tone === 'gold' ? C.goldSoft : tone === 'dark' ? 'rgba(60,230,180,0.12)' : C.sage;
  const fg = tone === 'gold' ? C.goldInk : tone === 'dark' ? C.mint : C.emerald;
  return <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * 0.52} color={fg} /></View>;
}

/* ------------------------------------------------------------------ buttons */
type BtnKind = 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger' | 'mint';
const btn: Record<BtnKind, { bg: string; fg: string; border?: string }> = {
  primary: { bg: C.emerald, fg: C.white },
  gold: { bg: C.gold, fg: C.noir },
  mint: { bg: C.mint, fg: C.noir },
  secondary: { bg: C.white, fg: C.emerald, border: C.line },
  ghost: { bg: 'transparent', fg: C.emerald },
  danger: { bg: C.danger, fg: C.white },
};
export function Button({ title, onPress, kind = 'primary', icon, loading, disabled, small, style, accessibilityLabel }: {
  title: string; onPress?: () => void; kind?: BtnKind; icon?: string; loading?: boolean; disabled?: boolean; small?: boolean;
  style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const k = btn[kind];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={() => { if (off) return; Haptics.selectionAsync().catch(() => {}); onPress?.(); }}
      style={({ pressed }) => [
        s.btn, small && s.btnSmall,
        { backgroundColor: k.bg, borderColor: k.border ?? k.bg, opacity: off ? 0.55 : pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        kind === 'ghost' && { paddingHorizontal: 6 },
        style,
      ]}>
      {loading ? <ActivityIndicator color={k.fg} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 17 : 19} color={k.fg} /> : null}
          <Text style={[s.btnText, small && { fontSize: 14 }, { color: k.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ surfaces */
export function Card({ children, style, onPress, tone = 'white', accessibilityLabel }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tone?: 'white' | 'sage' | 'gold' | 'dark'; accessibilityLabel?: string;
}) {
  const bg = { white: C.white, sage: C.sage, gold: C.goldSoft, dark: C.noir }[tone];
  const base = [s.card, { backgroundColor: bg, borderColor: tone === 'white' ? C.line : bg }, tone === 'white' && shadow, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [...base, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}>
      {children}
    </Pressable>
  );
}
export function Row({ children, gap = 10, style, align = 'center' }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; align?: 'center' | 'flex-start' }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap }, style]}>{children}</View>;
}
export function Gap({ h = 12 }: { h?: number }) { return <View style={{ height: h }} />; }
export function Divider() { return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line, marginVertical: 12 }} />; }

export function Pill({ label, tone = 'sage', icon }: { label: string; tone?: 'sage' | 'gold' | 'dark' | 'grey'; icon?: string }) {
  const c = { sage: [C.sage, C.emerald], gold: [C.goldSoft, C.goldInk], dark: ['rgba(60,230,180,0.14)', C.mint], grey: ['#ECEFEE', C.muted] }[tone];
  return (
    <View style={[s.pill, { backgroundColor: c[0] }]}>
      {icon ? <Icon name={icon} size={13} color={c[1]} width={2} /> : null}
      <Text style={[s.pillText, { color: c[1] }]}>{label}</Text>
    </View>
  );
}

/** Scrollable screen body on the ivory page colour. */
export const Screen = forwardRef<ComponentRef<typeof ScrollView>, { children: ReactNode; pad?: boolean; refresh?: ReactNode; style?: StyleProp<ViewStyle>; bottomInset?: boolean }>(
  function Screen({ children, pad = true, refresh, style, bottomInset = true }, ref) {
    const insets = useSafeAreaInsets();
    return (
      <ScrollView ref={ref} style={{ flex: 1, backgroundColor: C.ivory }} refreshControl={refresh as any}
        contentContainerStyle={[pad && { padding: 18 }, { paddingBottom: (bottomInset ? insets.bottom : 0) + 28 }, style]}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {children}
      </ScrollView>
    );
  });

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }}>
      <Txt v="h2" accessibilityRole="header">{title}</Txt>
      {action ? <Pressable onPress={onAction} hitSlop={10}><Txt v="label" color={C.emerald}>{action}</Txt></Pressable> : null}
    </Row>
  );
}

export function Notice({ text, tone = 'amber', icon = 'clock' }: { text: string; tone?: 'amber' | 'sage' | 'danger'; icon?: string }) {
  const c = { amber: [C.amberSoft, C.amber], sage: [C.sage, C.emerald], danger: [C.dangerSoft, C.danger] }[tone];
  return (
    <View style={[s.notice, { backgroundColor: c[0] }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <Icon name={icon} size={18} color={c[1]} width={2} />
      <Txt v="small" color={c[1]} style={{ flex: 1, fontFamily: F.medium }}>{text}</Txt>
    </View>
  );
}

export function Bullets({ items, color = C.ink }: { items: string[]; color?: string }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((x, i) => (
        <Row key={i} align="flex-start" gap={10}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.vivid, marginTop: 9 }} />
          <Txt style={{ flex: 1 }} color={color}>{x}</Txt>
        </Row>
      ))}
    </View>
  );
}
export function Steps({ items }: { items: [string, string][] }) {
  return (
    <View style={{ gap: 14 }}>
      {items.map(([h, p], i) => (
        <Row key={i} align="flex-start" gap={12}>
          <View style={s.stepNum}><Text style={s.stepNumText}>{i + 1}</Text></View>
          <View style={{ flex: 1 }}><Txt v="h3">{h}</Txt><Txt v="small">{p}</Txt></View>
        </Row>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ form fields */
export const Field = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { label: string; hint?: string; error?: string; secure?: boolean; unit?: string }>(
  function Field({ label, hint, error, secure, unit, style, ...p }, ref) {
    const [hidden, setHidden] = useState(true);
    const [focus, setFocus] = useState(false);
    return (
      <View style={{ marginBottom: 14 }}>
        <Txt v="label" style={{ marginBottom: 6 }}>{label}{unit ? <Txt v="small"> ({unit})</Txt> : null}</Txt>
        {hint ? <Txt v="small" style={{ marginBottom: 6 }}>{hint}</Txt> : null}
        <View style={[s.input, focus && { borderColor: C.emerald }, !!error && { borderColor: C.danger }]}>
          <TextInput
            ref={ref} {...p}
            accessibilityLabel={label}
            secureTextEntry={secure && hidden}
            placeholderTextColor={C.faint}
            onFocus={(e) => { setFocus(true); p.onFocus?.(e); }}
            onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
            style={[s.inputText, p.multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }, style]}
          />
          {secure ? (
            <Pressable onPress={() => setHidden(!hidden)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} style={{ paddingHorizontal: 12 }}>
              <Icon name="eye" size={20} color={hidden ? C.faint : C.emerald} />
            </Pressable>
          ) : null}
        </View>
        {error ? <Txt v="small" color={C.danger} style={{ marginTop: 5 }} accessibilityLiveRegion="polite">{error}</Txt> : null}
      </View>
    );
  });

/** A choice list that opens in a sheet (with search for long lists, e.g. countries). */
export function Select({ label, value, options, onChange, placeholder = 'Choose…', error, groups }: {
  label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void;
  placeholder?: string; error?: string; groups?: { title: string; values: string[] }[];
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value);
  const search = options.length > 12;
  const filtered = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;
  const data: ({ head: string } | { value: string; label: string })[] = !q && groups
    ? groups.flatMap((g) => [{ head: g.title }, ...g.values.map((v) => options.find((o) => o.value === v)!).filter(Boolean)])
    : filtered;
  return (
    <View style={{ marginBottom: 14 }}>
      <Txt v="label" style={{ marginBottom: 6 }}>{label}</Txt>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        style={[s.input, { paddingHorizontal: 14, justifyContent: 'space-between' }, !!error && { borderColor: C.danger }]}>
        <Txt color={current ? C.ink : C.faint}>{current?.label ?? placeholder}</Txt>
        <Icon name="arrow" size={16} color={C.muted} />
      </Pressable>
      {error ? <Txt v="small" color={C.danger} style={{ marginTop: 5 }}>{error}</Txt> : null}
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)} transparent={false}>
        <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: 12 }}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 }}>
            <Txt v="h2">{label}</Txt>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button"><Txt v="label" color={C.emerald}>Close</Txt></Pressable>
          </Row>
          {search ? (
            <View style={{ paddingHorizontal: 18, paddingBottom: 8 }}>
              <View style={s.input}>
                <View style={{ paddingLeft: 12 }}><Icon name="search" size={18} color={C.muted} /></View>
                <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={C.faint} style={s.inputText} autoCorrect={false} accessibilityLabel="Search" />
              </View>
            </View>
          ) : null}
          <FlatList
            data={data}
            keyExtractor={(item, i) => ('head' in item ? `h-${item.head}` : item.value) + i}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: insets.bottom + 24 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => 'head' in item ? (
              <Txt v="eyebrow" style={{ marginTop: 16, marginBottom: 6 }}>{item.head}</Txt>
            ) : (
              <Pressable onPress={() => { onChange(item.value); setOpen(false); setQ(''); }} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: item.value === value }}
                style={({ pressed }) => [s.option, item.value === value && { borderColor: C.emerald, backgroundColor: C.sage }, pressed && { opacity: 0.8 }]}>
                <Txt style={{ flex: 1 }}>{item.label}</Txt>
                {item.value === value ? <Icon name="check" size={18} /> : null}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

/** Single or multiple choice shown as chips. */
export function Chips({ options, value, onChange, multi }: { options: string[]; value: string | string[]; onChange: (v: any) => void; multi?: boolean }) {
  const sel = (o: string) => (multi ? Array.isArray(value) && value.includes(o) : value === o);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Pressable key={o} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityLabel={o} accessibilityState={{ checked: sel(o) }}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            if (!multi) return onChange(value === o ? '' : o);
            const arr = Array.isArray(value) ? value : [];
            onChange(arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o]);
          }}
          style={[s.chip, sel(o) && { backgroundColor: C.emerald, borderColor: C.emerald }]}>
          {sel(o) && multi ? <Icon name="check" size={14} color={C.white} width={2.4} /> : null}
          <Text style={[s.chipText, sel(o) && { color: C.white }]}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked }} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
      <View style={[s.box, checked && { backgroundColor: C.emerald, borderColor: C.emerald }]}>{checked ? <Icon name="check" size={15} color={C.white} width={2.6} /> : null}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function Segmented({ items, value, onChange }: { items: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {items.map((it) => (
        <Pressable key={it.value} onPress={() => onChange(it.value)} accessibilityRole="tab" accessibilityLabel={it.label} accessibilityState={{ selected: value === it.value }}
          style={[s.segItem, value === it.value && s.segOn]}>
          <Text style={[s.segText, value === it.value && { color: C.noir }]}>{it.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Empty({ icon = 'inbox', title, text, action, onAction }: { icon?: string; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20, gap: 8 }}>
      <IconTile name={icon} size={56} />
      <Txt v="h3" style={{ textAlign: 'center', marginTop: 6 }}>{title}</Txt>
      {text ? <Txt v="small" style={{ textAlign: 'center' }}>{text}</Txt> : null}
      {action ? <Button title={action} onPress={onAction} kind="secondary" small style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

/** Profile photo, or the initials on mint when there is none. */
export function Avatar({ uri, name, size = 44, ring }: { uri?: string | null; name?: string; size?: number; ring?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = (name || "?").trim().split(/s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const box = { width: size, height: size, borderRadius: size / 2, ...(ring ? { borderWidth: 2, borderColor: ring } : null) };
  if (uri && !failed) return <Image source={{ uri }} style={[box, { backgroundColor: C.sage }]} onError={() => setFailed(true)} accessibilityIgnoresInvertColors />;
  return (
    <View style={[box, { backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }]}>
      <Text style={{ fontFamily: F.bold, fontSize: size * 0.38, color: C.noir }}>{initials}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ivory }}><ActivityIndicator color={C.emerald} size="large" /></View>;
}

const s = StyleSheet.create({
  btn: { minHeight: 50, borderRadius: R.md, borderWidth: 1, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnSmall: { minHeight: 40, paddingHorizontal: 14, borderRadius: R.sm },
  btnText: { fontFamily: F.semi, fontSize: 15.5 },
  card: { borderRadius: R.lg, borderWidth: 1, padding: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill },
  pillText: { fontFamily: F.semi, fontSize: 12 },
  notice: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: R.md },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.noir, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNumText: { color: C.mint, fontFamily: F.bold, fontSize: 13 },
  input: { minHeight: 50, borderWidth: 1.2, borderColor: C.line, borderRadius: R.md, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center' },
  inputText: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.regular, fontSize: 16, color: C.ink },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, marginBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1.2, borderColor: C.line, backgroundColor: C.white },
  chipText: { fontFamily: F.medium, fontSize: 14, color: C.ink },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.6, borderColor: C.faint, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white, marginTop: 1 },
  seg: { flexDirection: 'row', backgroundColor: '#E4ECE9', borderRadius: R.md, padding: 4 },
  segItem: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: R.sm },
  segOn: { backgroundColor: C.white, ...shadow },
  segText: { fontFamily: F.semi, fontSize: 14, color: C.muted },
});
