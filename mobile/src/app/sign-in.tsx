import { type ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { errorText } from '@/lib/api';
import { Button, Field, Icon, Logo, Notice, Row, Txt } from '@/ui/kit';
import { C, R, shadow } from '@/ui/theme';

/** «بوابة التعليم والتدريب»: the only way into the app (same accounts as the website). English only. */
export default function SignIn() {
  const { signIn } = useAuth();
  const { content } = useContent();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pw = useRef<ComponentRef<typeof TextInput>>(null);

  async function submit() {
    if (!id.trim() || !password) { setError('Enter your email (or username) and your password.'); return; }
    setBusy(true); setError('');
    const r = await signIn(id, password);
    setBusy(false);
    if (!r.ok) setError(errorText(r.data.error, r.data as any));
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.noir }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={[st.hero, { paddingTop: insets.top + 28 }]}>
            <Logo light width={190} />
            <View style={st.rule} />
            <Txt v="eyebrow" color={C.mint}>Education and training portal</Txt>
            <Txt v="display" color={C.white} style={{ marginTop: 8 }}>Wound-care learning for{'\n'}<Txt v="display" color={C.mint}>healthcare professionals</Txt></Txt>
            <Txt v="body" color={C.onDark} style={{ marginTop: 10 }}>
              {content.free.length} free courses, {content.advanced.length} advanced courses, educational videos, ABWM exam preparation, the community and the wound report tool. In English, from anywhere in the world.
            </Txt>
          </View>

          <View style={[st.sheet, { paddingBottom: insets.bottom + 24 }]}>
            <Txt v="h1">Welcome back</Txt>
            <Txt v="small" style={{ marginBottom: 18 }}>Sign in with your email and password.</Txt>
            <Field label="Email or username" value={id} onChangeText={setId} autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
              textContentType="username" autoComplete="email" returnKeyType="next" onSubmitEditing={() => pw.current?.focus()} />
            <Field ref={pw} label="Password" value={password} onChangeText={setPassword} secure textContentType="password" autoComplete="current-password"
              returnKeyType="go" onSubmitEditing={submit} />
            {error ? <><Notice text={error} tone="danger" icon="lock" /><View style={{ height: 12 }} /></> : null}
            <Button title="Sign in" onPress={submit} loading={busy} />
            <Pressable onPress={() => router.push('/forgot')} style={{ alignSelf: 'center', paddingVertical: 14 }} accessibilityRole="link">
              <Txt v="label" color={C.emerald}>Forgot your password?</Txt>
            </Pressable>
            <View style={st.or}>
              <Txt v="small">No account yet?</Txt>
            </View>
            <Button title="Create a free account" kind="secondary" onPress={() => router.push('/sign-up')} />

            <Row style={{ justifyContent: 'center', marginTop: 26, gap: 18, flexWrap: 'wrap' }}>
              <Pressable onPress={() => WebBrowser.openBrowserAsync(content.platform.privacy)} accessibilityRole="link">
                <Txt v="caption" color={C.muted}>Privacy & disclaimer</Txt>
              </Pressable>
              <Pressable onPress={() => Linking.openURL(`mailto:${content.platform.support}?subject=${encodeURIComponent('Education and training portal account help')}`)} accessibilityRole="link">
                <Row gap={5}><Icon name="mail" size={14} color={C.muted} /><Txt v="caption" color={C.muted}>{content.platform.support}</Txt></Row>
              </Pressable>
            </Row>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 34 },
  rule: { width: 44, height: 3, borderRadius: 2, backgroundColor: C.gold, marginTop: 26, marginBottom: 16 },
  sheet: { flexGrow: 1, backgroundColor: C.ivory, borderTopLeftRadius: R.xl + 4, borderTopRightRadius: R.xl + 4, padding: 22, paddingTop: 26, ...shadow },
  or: { alignItems: 'center', marginBottom: 10, marginTop: 4 },
});
