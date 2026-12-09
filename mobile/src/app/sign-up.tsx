import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { errorText, fieldText } from '@/lib/api';
import { Button, Check, Field, Notice, Screen, Select, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** New account: the same fields and rules as the website's sign-up (name, username, email, password, profession, country, consent). */
export default function SignUp() {
  const { signUp, open } = useAuth();
  const { content } = useContent();
  const [f, setF] = useState({ name: '', username: '', email: '', password: '', profession: '', country: '' });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF({ ...f, [k]: v }); if (errors[k]) setErrors({ ...errors, [k]: '' }); };

  const professions = useMemo(() => Object.entries(content.professions).map(([value, label]) => ({ value, label })), [content]);
  const countries = useMemo(() => content.countries.map((c) => ({ value: c.code, label: c.name })), [content]);
  const groups = useMemo(() => [
    { title: 'Arab countries', values: countries.filter((c) => content.arabCountries.includes(c.value)).map((c) => c.value) },
    { title: 'All countries', values: countries.map((c) => c.value) },
  ], [countries, content]);

  function check() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = fieldText.name;
    if (!/^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/.test(f.username.trim().toLowerCase())) e.username = fieldText.username;
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) e.email = fieldText.email;
    if (f.password.length < 8 || f.password.length > 128) e.password = fieldText.password;
    if (!f.profession) e.profession = fieldText.profession;
    if (!f.country) e.country = fieldText.country;
    if (!accept) e.accept = 'Your agreement is needed to create the account.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit() {
    setError('');
    if (!check()) { setError(errorText('invalid')); return; }
    setBusy(true);
    const r = await signUp({ ...f, username: f.username.trim().toLowerCase(), email: f.email.trim(), accept: true });
    setBusy(false);
    if (!r.ok) {
      if (r.data.fields) setErrors(Object.fromEntries(Object.entries(r.data.fields).map(([k, v]) => [k, fieldText[String(v)] ?? fieldText[k] ?? 'Check this field.'])));
      setError(errorText(r.data.error));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen>
        <Txt v="h1">Create your free account</Txt>
        <Txt v="small" style={{ marginBottom: 16 }}>It takes a minute, then every part of Education and training opens.</Txt>
        {open === false ? <View style={{ marginBottom: 16 }}><Notice text={`Sign-up is not available right now: the portal is in development. Thank you for your interest. For any question, email the team at ${content.platform.support}`} /></View> : null}
        <Field label="Full name" value={f.name} onChangeText={set('name')} autoComplete="name" textContentType="name" error={errors.name} />
        <Field label="Username" hint="Lower-case English letters and numbers, e.g. sara.nurse" value={f.username} onChangeText={set('username')}
          autoCapitalize="none" autoCorrect={false} autoComplete="username-new" error={errors.username} />
        <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={errors.email} />
        <Field label="Password" hint="At least 8 characters" value={f.password} onChangeText={set('password')} secure autoComplete="new-password" textContentType="newPassword" error={errors.password} />
        <Select label="Profession" value={f.profession} options={professions} onChange={set('profession')} error={errors.profession} />
        <Select label="Country" value={f.country} options={countries} groups={groups} onChange={set('country')} error={errors.country} />
        <Check checked={accept} onChange={(v) => { setAccept(v); if (v) setErrors({ ...errors, accept: '' }); }}>
          <Txt v="small" color={C.ink}>
            I agree to the{' '}
            <Txt v="small" color={C.emerald} style={{ textDecorationLine: 'underline' }} onPress={() => WebBrowser.openBrowserAsync(content.platform.privacy)}>privacy policy and terms of use</Txt>
            , and understand that the courses are education for healthcare professionals and do not replace local rules of practice.
          </Txt>
        </Check>
        {errors.accept ? <Txt v="small" color={C.danger} style={{ marginTop: -8, marginBottom: 12 }}>{errors.accept}</Txt> : null}
        {error ? <View style={{ marginBottom: 12 }}><Notice text={error} tone="danger" icon="lock" /></View> : null}
        <Button title="Create account" onPress={submit} loading={busy} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
