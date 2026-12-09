import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { errorText, fieldText } from '@/lib/api';
import { pushSupported, registerPush, pushEnabled } from '@/lib/push';
import { Bullets, Button, Card, Field, Icon, IconTile, Notice, Pill, Row, Screen, Txt } from '@/ui/kit';
import { C, R } from '@/ui/theme';

const formatIcon: Record<string, string> = { recorded: 'play', live: 'globe', onsite: 'home' };
const STEPS = ['Format', 'Who is it for?', 'Details', 'Review'];

/** Enrolment request for an advanced course, in numbered steps (as on the website). Sent to the same server. */
export default function Enrol() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content } = useContent();
  const { enrol, token } = useAuth();
  const c = content.advanced.find((x) => x.id === id);
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ format: '', audience: '', org: '', participants: '', location: '', phone: '', timing: '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<null | { ref: string }>(null);
  const [notify, setNotify] = useState<'idle' | 'on' | 'off'>('idle');
  const set = (k: keyof typeof v) => (x: string) => { setV({ ...v, [k]: x }); if (errors[k]) setErrors({ ...errors, [k]: '' }); };
  if (!c) return null;

  const group = v.audience !== '' && v.audience !== 'individual';
  const needsOrg = v.audience === 'company' || v.audience === 'hospital';

  function check(s: number) {
    const e: Record<string, string> = {};
    if (s === 0 && !v.format) e.format = fieldText.format;
    if (s === 1) {
      if (!v.audience) e.audience = fieldText.audience;
      if (needsOrg && v.org.trim().length < 2) e.org = fieldText.org;
      const n = parseInt(v.participants, 10);
      if (group && !(n >= 2 && n <= 1000)) e.participants = fieldText.participants;
    }
    if (s === 2) {
      if (v.format === 'onsite' && v.location.trim().length < 2) e.location = fieldText.location;
      if (v.phone.trim() && !/^\+?[\d\s()-]{8,20}$/.test(v.phone.trim())) e.phone = fieldText.phone;
    }
    setErrors(e);
    return !Object.keys(e).length;
  }
  const nextStep = () => { if (check(step)) setStep(step + 1); };

  async function submit() {
    if (![0, 1, 2].every((s) => check(s))) { setError(errorText('invalid')); return; }
    setBusy(true); setError('');
    const r = await enrol({ course: c!.id, ...v, participants: group ? parseInt(v.participants, 10) : 1 });
    setBusy(false);
    if (!r.ok) {
      if (r.data.fields) {
        const fe = Object.fromEntries(Object.entries(r.data.fields).map(([k, x]) => [k, fieldText[String(x)] ?? fieldText[k] ?? 'Check this field.']));
        setErrors(fe);
        setStep(fe.format ? 0 : fe.audience || fe.org || fe.participants ? 1 : 2);
      }
      setError(errorText(r.data.error));
      return;
    }
    setSent({ ref: r.data.request?.ref ?? '' });
    if (await pushEnabled()) setNotify('on');
  }

  if (sent) {
    return (
      <Screen>
        <IconTile name="check" size={60} />
        <Txt v="h1" style={{ marginTop: 14 }}>Your request has been sent</Txt>
        {sent.ref ? <Txt v="lead">Reference <Txt v="lead" color={C.noir} style={{ fontFamily: 'Inter_700Bold' }}>{sent.ref}</Txt></Txt> : null}
        <Card style={{ marginTop: 18 }}>
          <Bullets items={['The Speranza team reviews your request.', 'We contact you to confirm the price, dates and payment.', 'You follow the status under My requests.']} />
        </Card>
        {pushSupported() && notify !== 'on' ? (
          <Card tone="sage" style={{ marginTop: 14 }}>
            <Txt v="h3">Get notified when the status changes?</Txt>
            <Txt v="small" color={C.ink} style={{ marginVertical: 6 }}>Only a short line with the request reference and its new status.</Txt>
            {notify === 'off' ? <Txt v="small" color={C.danger}>Notifications are off for this app. You can turn them on in your phone settings.</Txt> : (
              <Button title="Turn on notifications" small kind="secondary" icon="spark" onPress={async () => setNotify((await registerPush(token!, true)) ? 'on' : 'off')} style={{ alignSelf: 'flex-start' }} />
            )}
          </Card>
        ) : null}
        <View style={{ gap: 10, marginTop: 22 }}>
          <Button title="View my requests" onPress={() => { router.dismissAll?.(); router.push('/requests'); }} />
          <Button title="Back to advanced courses" kind="secondary" onPress={() => { router.dismissAll?.(); router.navigate({ pathname: '/courses', params: { tab: 'advanced' } }); }} />
        </View>
      </Screen>
    );
  }

  const Option = ({ on, title, desc, icon, tag, onPress }: { on: boolean; title: string; desc?: string; icon?: string; tag?: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={tag ? `${title}, ${tag}` : title} accessibilityHint={desc}
      style={{ borderWidth: 1.5, borderColor: on ? C.emerald : C.line, backgroundColor: on ? C.sage : C.white, borderRadius: R.lg, padding: 14, marginBottom: 10 }}>
      <Row align="flex-start" gap={12}>
        {icon ? <Icon name={icon} color={on ? C.emerald : C.muted} /> : null}
        <View style={{ flex: 1 }}>
          <Row gap={8} style={{ flexWrap: 'wrap' }}><Txt v="h3">{title}</Txt>{tag ? <Pill label={tag} tone="gold" /> : null}</Row>
          {desc ? <Txt v="small">{desc}</Txt> : null}
        </View>
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.emerald : C.faint, alignItems: 'center', justifyContent: 'center' }}>
          {on ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.emerald }} /> : null}
        </View>
      </Row>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={70}>
      <Screen>
        <Txt v="caption">Course</Txt>
        <Txt v="h2">{c.title}</Txt>
        <Row gap={6} style={{ marginTop: 16, marginBottom: 6 }}>
          {STEPS.map((s, i) => <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.emerald : C.line }} />)}
        </Row>
        <Txt v="eyebrow" style={{ marginBottom: 14 }}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Txt>

        {step === 0 ? (
          <>
            <Txt v="small" style={{ marginBottom: 12 }}>Tell us how you would like to take the course. Group training is arranged in advance with the Speranza team.</Txt>
            {Object.entries(content.formats).map(([k, f]) => (
              <Option key={k} on={v.format === k} title={f.title} desc={f.desc} icon={formatIcon[k]} tag={f.onRequest ? 'On request' : undefined} onPress={() => set('format')(k)} />
            ))}
            {errors.format ? <Txt v="small" color={C.danger}>{errors.format}</Txt> : null}
          </>
        ) : step === 1 ? (
          <>
            {Object.entries(content.audiences).map(([k, label]) => (
              <Option key={k} on={v.audience === k} title={label} onPress={() => set('audience')(k)} />
            ))}
            {errors.audience ? <Txt v="small" color={C.danger} style={{ marginBottom: 10 }}>{errors.audience}</Txt> : null}
            {group ? (
              <>
                <Notice tone="sage" icon="team" text="This request is arranged in advance with the Speranza team before the dates and price are confirmed." />
                <View style={{ height: 14 }} />
                <Field label={needsOrg ? 'Organisation' : 'Organisation or group (optional)'} value={v.org} onChangeText={set('org')} error={errors.org} />
                <Field label="Participants" value={v.participants} onChangeText={set('participants')} keyboardType="number-pad" error={errors.participants} />
              </>
            ) : null}
          </>
        ) : step === 2 ? (
          <>
            {v.format === 'onsite' ? <Field label="Training location (country and city)" value={v.location} onChangeText={set('location')} error={errors.location} /> : null}
            <Field label="WhatsApp number (optional)" hint="With the country code, e.g. +962 7…" value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" error={errors.phone} />
            <Field label="Preferred timing" hint="For example: evenings, or in February." value={v.timing} onChangeText={set('timing')} maxLength={160} />
            <Field label="Notes" value={v.notes} onChangeText={set('notes')} multiline maxLength={600} />
          </>
        ) : (
          <>
            <Card>
              {([
                ['Course', c.title],
                ['Format', content.formats[v.format]?.title],
                ['For', content.audiences[v.audience]],
                group && v.org ? ['Organisation', v.org] : null,
                group ? ['Participants', v.participants] : null,
                v.location ? ['Location', v.location] : null,
                v.phone ? ['WhatsApp', v.phone] : null,
                v.timing ? ['Preferred timing', v.timing] : null,
                v.notes ? ['Notes', v.notes] : null,
                ['Price', 'Confirmed by the team after your request'],
              ].filter(Boolean) as [string, string][]).map(([k, x], i) => (
                <View key={k} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <Txt v="caption">{k}</Txt><Txt>{x}</Txt>
                </View>
              ))}
            </Card>
            <View style={{ marginTop: 12 }}><Notice tone="sage" icon="mail" text="Nothing is paid in the app. The team emails you to confirm the price and dates." /></View>
          </>
        )}

        {error ? <View style={{ marginTop: 12 }}><Notice text={error} tone="danger" /></View> : null}
        <Row gap={10} style={{ marginTop: 20 }}>
          {step > 0 ? <Button title="Previous" kind="secondary" onPress={() => { setErrors({}); setStep(step - 1); }} style={{ flex: 1 }} /> : null}
          {step < STEPS.length - 1
            ? <Button title="Next" onPress={nextStep} style={{ flex: 1 }} />
            : <Button title="Send request" kind="gold" onPress={submit} loading={busy} style={{ flex: 1 }} />}
        </Row>
      </Screen>
    </KeyboardAvoidingView>
  );
}
