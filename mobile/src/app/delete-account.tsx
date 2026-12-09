import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { errorText } from '@/lib/api';
import { Bullets, Button, Card, Field, IconTile, Notice, Screen, Txt } from '@/ui/kit';

/** Self-service account deletion (required by Apple and Google): password confirms; everything is deleted. */
export default function DeleteAccount() {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!password) { setError('Type your password to confirm.'); return; }
    setBusy(true); setError('');
    const r = await deleteAccount(password);
    setBusy(false);
    if (!r.ok) setError(r.data.error === 'wrong' ? 'The password is not correct.' : errorText(r.data.error));
  }

  return (
    <Screen>
      <IconTile name="lock" size={52} />
      <Txt v="h1" style={{ marginTop: 12 }}>Delete your account</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>Permanently deletes your account, your progress and your requests. This cannot be undone.</Txt>
      <Card style={{ marginVertical: 18 }}>
        <Bullets items={['Your profile and sign-in details', 'Your progress in the free courses', 'Your enrolment requests and their history', 'This phone’s notification registration']} />
      </Card>
      <Field label="Password" value={password} onChangeText={(v) => { setPassword(v); setError(''); }} secure autoComplete="current-password" textContentType="password" />
      {error ? <View style={{ marginBottom: 12 }}><Notice text={error} tone="danger" icon="lock" /></View> : null}
      <Button title="Delete my account" kind="danger" onPress={submit} loading={busy} />
    </Screen>
  );
}
