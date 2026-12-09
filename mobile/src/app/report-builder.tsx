import { type ComponentRef, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { File } from 'expo-file-system';
import { useContent } from '@/lib/content';
import {
  areaInfo, buildReport, dateError, format, numberError, reportHtml, sectionFilled, tissueAny, tissueSum, today, useReport, type Values,
} from '@/lib/report';
import { confirm, inform } from '@/lib/confirm';
import type { ReportField, ReportSection } from '@/lib/types';
import { Button, Card, Chips, Field, Icon, Logo, Notice, Row, Txt } from '@/ui/kit';
import { logoHorizontal } from '@/ui/logo-svg';
import { C, F, R } from '@/ui/theme';

/**
 * The wound report, step by step (one section at a time, as in the website's pop-up), then the report itself.
 * Same sections, labels, ranges and calculations as the website tool.
 */
export default function ReportBuilder() {
  const { content } = useContent();
  const t = content.report.copy;
  const sections = content.report.sections;
  const { values, setValues, photo, setPhoto, reset } = useReport();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<'form' | 'report'>('form');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const last = sections.length - 1;
  const sec = sections[step];

  const set = (id: string, v: string | string[]) => { setValues({ ...values, [id]: v }); if (errors[id]) setErrors({ ...errors, [id]: '' }); setStatus(''); };
  const validate = (list: ReportSection[]) => {
    const e: Record<string, string> = {};
    for (const s of list) for (const f of s.fields) {
      const m = f.type === 'number' ? numberError(f, values[f.id], t) : f.type === 'date' ? dateError(values[f.id]) : '';
      if (m) e[f.id] = m;
    }
    setErrors(e);
    return Object.keys(e);
  };
  const go = (i: number) => { setStep(Math.max(0, Math.min(last, i))); setMode('form'); setStatus(''); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const next = () => { if (validate([sec]).length) { setStatus(t.invalid); return; } go(step + 1); };
  const built = buildReport(sections, values, t, photo);
  const create = () => {
    const bad = validate(sections);
    if (bad.length) { const i = sections.findIndex((s) => s.fields.some((f) => bad.includes(f.id))); go(i); setStatus(t.invalid); return; }
    if (built.filled <= 1) { setStatus(t.empty); return; }
    setStatus(''); setMode('report'); scroll.current?.scrollTo({ y: 0, animated: false });
  };

  async function close() {
    const any = !!photo || sections.some((s) => sectionFilled(s, values, photo));
    if (!any || await confirm(t.close, 'Your entries stay in the app until you close it or clear the form.', t.close)) router.back();
  }

  async function pickPhoto(camera: boolean) {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { inform('Permission needed', camera ? 'Allow camera access for Speranza Health in your phone settings.' : 'Allow photo access for Speranza Health in your phone settings.'); return; }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: true, exif: false };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled && r.assets?.[0]) { const a = r.assets[0]; setPhoto({ uri: a.uri, base64: a.base64, mime: a.mimeType }); }
  }

  const html = () => reportHtml(built, t, photo, logoHorizontal);
  async function sharePdf() {
    setBusy(true);
    try {
      if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) { await Print.printAsync({ html: html() }); return; }
      const { uri } = await Print.printToFileAsync({ html: html() });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.reportH });
      try { new File(uri).delete(); } catch { /* already gone */ }
    } catch { inform('Could not create the PDF', 'Please try again.'); } finally { setBusy(false); }
  }
  async function print() { try { await Print.printAsync({ html: html() }); } catch { /* cancelled */ } }
  async function copyText() { await Clipboard.setStringAsync(built.text); setStatus(t.copied); }
  async function clearAll() { if (await confirm(t.clear, t.confirmClear, t.clear, true)) { reset(); setErrors({}); go(0); } }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ivory }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{
        title: mode === 'report' ? t.reportH : t.step.replace('{n}', String(step + 1)).replace('{t}', String(sections.length)),
        headerLeft: () => (
          <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.close} style={{ paddingRight: 8 }}>
            <Txt v="label" color={C.emerald}>{t.close}</Txt>
          </Pressable>
        ),
      }} />

      {mode === 'form' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 8, gap: 8 }}
          accessibilityLabel={t.navLabel}>
          {sections.map((s, i) => {
            const filled = sectionFilled(s, values, photo);
            const on = i === step;
            return (
              <Pressable key={s.id} onPress={() => go(i)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${i + 1}. ${s.title}${filled ? ', filled' : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 36, borderRadius: R.pill, borderWidth: 1.2, borderColor: on ? C.emerald : C.line, backgroundColor: on ? C.emerald : C.white }}>
                {filled && !on ? <Icon name="check" size={14} color={C.vivid} width={2.4} /> : <Txt v="caption" color={on ? C.white : C.muted} style={{ fontFamily: F.bold }}>{i + 1}</Txt>}
                <Txt v="caption" color={on ? C.white : C.ink} style={{ fontFamily: F.medium }} numberOfLines={1}>{s.title}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {mode === 'form' ? (
          <>
            <Row gap={10} style={{ marginBottom: 14 }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.noir, alignItems: 'center', justifyContent: 'center' }}>
                <Txt v="label" color={C.mint}>{step + 1}</Txt>
              </View>
              <Txt v="h2" style={{ flex: 1 }}>{sec.title}</Txt>
            </Row>
            {sec.fields.map((f) => <FieldFor key={f.id} f={f} values={values} set={set} error={errors[f.id]} photo={photo} pick={pickPhoto} removePhoto={() => setPhoto(null)} />)}
            <Calc sec={sec} values={values} t={t} />
          </>
        ) : (
          <ReportView built={built} t={t} photoUri={photo?.uri} />
        )}
        {status ? <View style={{ marginTop: 12 }}><Notice text={status} tone={status === t.copied ? 'sage' : 'danger'} icon={status === t.copied ? 'check' : 'doc'} /></View> : null}
      </ScrollView>

      <View style={{ padding: 14, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white, gap: 10 }}>
        {mode === 'form' ? (
          <Row gap={10}>
            {step > 0 ? <Button title={t.prev} kind="secondary" onPress={() => go(step - 1)} style={{ flex: 1 }} /> : null}
            {step < last ? <Button title={t.next} onPress={next} style={{ flex: 1 }} /> : <Button title={t.generate} kind="gold" onPress={create} style={{ flex: 1 }} />}
          </Row>
        ) : (
          <>
            <Button title="Share PDF" icon="doc" onPress={sharePdf} loading={busy} />
            <Row gap={10}>
              <Button title="Print" kind="secondary" small onPress={print} style={{ flex: 1 }} />
              <Button title={t.copy} kind="secondary" small onPress={copyText} style={{ flex: 1 }} />
            </Row>
            <Row gap={10}>
              <Button title={t.edit} kind="ghost" small onPress={() => go(step)} style={{ flex: 1 }} />
              <Button title={t.clear} kind="ghost" small onPress={clearAll} style={{ flex: 1 }} />
            </Row>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function FieldFor({ f, values, set, error, photo, pick, removePhoto }: {
  f: ReportField; values: Values; set: (id: string, v: string | string[]) => void; error?: string;
  photo: { uri: string } | null; pick: (camera: boolean) => void; removePhoto: () => void;
}) {
  const v = values[f.id];
  const str = typeof v === 'string' ? v : '';
  if (f.type === 'select' || f.type === 'checks') {
    return (
      <View style={{ marginBottom: 18 }}>
        <Txt v="label" style={{ marginBottom: 8 }}>{f.label}</Txt>
        <Chips options={f.options ?? []} value={f.type === 'checks' ? (Array.isArray(v) ? v : []) : str} multi={f.type === 'checks'} onChange={(x: string | string[]) => set(f.id, x)} />
      </View>
    );
  }
  if (f.type === 'file') {
    return (
      <View style={{ marginBottom: 18 }}>
        <Txt v="label">{f.label}</Txt>
        {f.hint ? <Txt v="small" style={{ marginTop: 4, marginBottom: 10 }}>{f.hint}</Txt> : null}
        {photo ? (
          <>
            <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: R.lg, backgroundColor: C.line }} resizeMode="cover" accessibilityLabel={f.label} />
            <Button title="Remove photo" kind="ghost" small onPress={removePhoto} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
          </>
        ) : (
          <Row gap={10}>
            {Platform.OS !== 'web' ? <Button title="Take photo" kind="secondary" small icon="image" onPress={() => pick(true)} style={{ flex: 1 }} /> : null}
            <Button title="Choose photo" kind="secondary" small icon="image" onPress={() => pick(false)} style={{ flex: 1 }} />
          </Row>
        )}
      </View>
    );
  }
  if (f.type === 'date') {
    return (
      <View>
        <Field label={f.label} value={str} onChangeText={(x) => set(f.id, x)} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" maxLength={10} error={error} autoCorrect={false} />
        <Button title="Today" kind="ghost" small onPress={() => set(f.id, today())} style={{ alignSelf: 'flex-start', marginTop: -8, marginBottom: 8 }} />
      </View>
    );
  }
  return (
    <Field label={f.label} hint={f.hint ?? undefined} unit={f.unit ?? undefined} value={str} onChangeText={(x) => set(f.id, x)} error={error}
      keyboardType={f.type === 'number' ? 'decimal-pad' : 'default'} multiline={f.type === 'textarea'} autoCorrect={false} autoComplete="off" importantForAutofill="no" />
  );
}

function Calc({ sec, values, t }: { sec: ReportSection; values: Values; t: Record<string, string> }) {
  if (sec.calc === 'area') {
    const a = areaInfo(values, t);
    if (!a) return null;
    return <Notice tone="sage" icon="ruler" text={`${t.area}: ${format(a.area)} cm²${a.change ? ` · ${t.change}: ${a.change}` : ''}`} />;
  }
  if (sec.calc === 'tissue' && tissueAny(values)) {
    const sum = tissueSum(values);
    return <Notice tone={sum === 100 ? 'sage' : 'amber'} icon="layers" text={`${t.tissueSum}: ${format(sum)}%${sum !== 100 ? ` · ${t.tissueWarn}` : ''}`} />;
  }
  return null;
}

function ReportView({ built, t, photoUri }: { built: ReturnType<typeof buildReport>; t: Record<string, string>; photoUri?: string }) {
  return (
    <View>
      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Txt v="h2">{t.reportH}</Txt>
            {built.sub ? <Txt v="small">{built.sub}</Txt> : null}
          </View>
          <Logo width={110} />
        </Row>
      </Card>
      {built.sections.map((s) => (
        <Card key={s.title} style={{ marginTop: 10 }}>
          <Txt v="h3" color={C.emerald} style={{ marginBottom: 6 }}>{s.title}</Txt>
          {s.rows.map(([k, x]) => (
            <View key={k} style={{ paddingVertical: 5 }}>
              <Txt v="caption">{k}</Txt>
              <Txt style={{ fontFamily: F.semi }}>{x}</Txt>
            </View>
          ))}
          {s.photo && photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: R.md, marginTop: 8 }} accessibilityLabel={s.title} /> : null}
        </Card>
      ))}
      <Row gap={14} style={{ marginTop: 18 }}>
        <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 4 }}><Txt v="caption">{t.signature}</Txt></View>
        <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 4 }}><Txt v="caption">{t.stamp}</Txt></View>
      </Row>
      <Txt v="caption" style={{ marginTop: 12 }}>{t.foot}</Txt>
    </View>
  );
}
