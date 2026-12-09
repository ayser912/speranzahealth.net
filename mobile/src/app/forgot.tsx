import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { errorText, fieldText } from '@/lib/api';
import { Button, Field, IconTile, Notice, Screen, Txt } from '@/ui/kit';

/**
 * Forgot password: the server emails a link (the same as the website's). The link opens the website, where the new
 * password is chosen; then the person signs in here with it.
 */
export default function Forgot() {
  const { forgot } = useAuth();
  const { content } = useContent();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState<null | 'mail' | 'nomail'>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) { setError(fieldText.email); return; }
    setBusy(true); setError('');
    const r = await forgot(email);
    setBusy(false);
    if (!r.ok) { setError(errorText(r.data.error)); return; }
    setSent(r.data.mail === false ? 'nomail' : 'mail');
  }

  if (sent) {
    return (
      <Screen>
        <View style={{ alignItems: 'flex-start', gap: 12 }}>
          <IconTile name="mail" size={56} />
          <Txt v="h1">Check your email</Txt>
          {sent === 'mail' ? (
            <Txt v="lead">If this email is registered, you will receive a message within a few minutes with a link to choose a new password. Check your spam folder too. Open the link, choose the new password, then sign in here.</Txt>
          ) : (
            <Txt v="lead">Password reset by email is not available right now. Email us at {content.platform.support} and we will send you a link to choose a new password.</Txt>
          )}
        </View>
        <View style={{ height: 22 }} />
        <Button title="Back to sign in" onPress={() => router.back()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Txt v="h1">Reset your password</Txt>
      <Txt v="small" style={{ marginBottom: 18 }}>Enter the email you registered with and we will send you a link to choose a new password.</Txt>
      <Field label="Email" value={email} onChangeText={(v) => { setEmail(v); setError(''); }} autoCapitalize="none" keyboardType="email-address"
        autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={submit} />
      {error ? <View style={{ marginBottom: 12 }}><Notice text={error} tone="danger" icon="mail" /></View> : null}
      <Button title="Send the link" onPress={submit} loading={busy} />
    </Screen>
  );
}
