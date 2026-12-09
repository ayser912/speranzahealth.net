import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { openWeb } from '@/lib/links';
import { Button, Card, Check, Chips, Notice, Screen, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/**
 * ABWM programme registration / community membership application. As on the website (QuickContact), nothing is
 * sent by the app: it prepares a message in WhatsApp or the email app, and the person reviews it and sends it.
 * Only name, profession, email and the preferred contact method — never health information.
 */
const METHODS = ['WhatsApp', 'Phone call', 'Email'];
export default function Interest() {
  const { kind } = useLocalSearchParams<{ kind: 'abwm' | 'community' }>();
  const { user } = useAuth();
  const { content } = useContent();
  const copy = kind === 'community'
    ? { title: content.community.formH, intro: content.community.formP, topic: content.community.topic, submit: content.community.submit }
    : { title: content.abwm.regH, intro: content.abwm.regP, topic: content.abwm.topic, submit: content.abwm.submit };
  const [method, setMethod] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const profession = content.professions[user?.profession ?? ''] ?? user?.profession ?? '';

  async function send() {
    if (!method) { setError('Choose how you would like to be contacted.'); return; }
    if (!consent) { setError('Consent to be contacted is required to send the request.'); return; }
    setError('');
    const text = [
      'Hello Speranza Health team,', '', copy.topic,
      `Name: ${user?.name ?? ''}`, `Profession: ${profession}`, `Email: ${user?.email ?? ''}`, `Preferred contact method: ${method}`,
      '', 'Sent from the Speranza Health app.',
    ].join('\n');
    const url = method === 'Email'
      ? `mailto:${content.platform.support}?subject=${encodeURIComponent('Request for the Speranza Health team')}&body=${encodeURIComponent(text)}`
      : `https://wa.me/${content.platform.whatsapp}?text=${encodeURIComponent(text)}`;
    try { await Linking.openURL(url); setDone(true); } catch { setError('Could not open the app to send the message. Email us at ' + content.platform.support); }
  }

  return (
    <Screen>
      <Txt v="h1">{copy.title}</Txt>
      <Txt v="small" style={{ marginTop: 6, marginBottom: 16 }}>{copy.intro}</Txt>
      <Card style={{ marginBottom: 16 }}>
        {[['Name', user?.name], ['Profession', profession], ['Email', user?.email]].map(([k, v], i) => (
          <View key={k} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Txt v="caption">{k}</Txt><Txt>{v}</Txt>
          </View>
        ))}
      </Card>
      <Txt v="label" style={{ marginBottom: 8 }}>Preferred contact method</Txt>
      <Chips options={METHODS} value={method} onChange={(v: string) => { setMethod(v); setError(''); }} />
      <View style={{ height: 16 }} />
      <Check checked={consent} onChange={(v) => { setConsent(v); setError(''); }}>
        <Txt v="small" color={C.ink}>
          I agree to be contacted about my request, and I have read the{' '}
          <Txt v="small" color={C.emerald} style={{ textDecorationLine: 'underline' }} onPress={() => openWeb(content.platform.privacy)}>privacy & disclaimer</Txt>.
        </Txt>
      </Check>
      <Txt v="small" style={{ marginBottom: 14 }}>When you send, a ready-made message opens in WhatsApp or your email app so you can review it first.</Txt>
      {error ? <View style={{ marginBottom: 12 }}><Notice text={error} tone="danger" /></View> : null}
      {done ? <View style={{ marginBottom: 12 }}><Notice tone="sage" icon="check" text="Your message is ready. Review it in the app that opened, then press send." /></View> : null}
      <Button title={copy.submit} kind="gold" onPress={send} />
      {done ? <Button title="Done" kind="ghost" onPress={() => router.back()} style={{ marginTop: 8 }} /> : null}
    </Screen>
  );
}
