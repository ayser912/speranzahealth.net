import { useEffect, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import { confirm, inform } from '@/lib/confirm';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { openWeb } from '@/lib/links';
import { pushEnabled, pushSupported, registerPush, unregisterPush } from '@/lib/push';
import { Card, Icon, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { C, F } from '@/ui/theme';

/** Account: profile, requests, notifications, help (email only), privacy, sign out, delete account. */
export default function Account() {
  const { user, token, signOut } = useAuth();
  const { content } = useContent();
  const [notif, setNotif] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  useEffect(() => { pushEnabled().then(setNotif); }, []);
  const initials = (user?.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const openCount = (user?.requests ?? []).filter((r) => r.status === 'new' || r.status === 'coordinating').length;

  async function toggleNotif(on: boolean) {
    if (!token) return;
    setNotifBusy(true);
    if (on) {
      const ok = await registerPush(token, true);
      setNotif(ok);
      if (!ok) inform('Notifications are off', 'Allow notifications for Speranza Health in your phone settings, then try again.');
    } else { await unregisterPush(token); setNotif(false); }
    setNotifBusy(false);
  }

  const Item = ({ icon, title, sub, onPress, danger, right }: { icon: string; title: string; sub?: string; onPress?: () => void; danger?: boolean; right?: React.ReactNode }) => (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={sub ? `${title}, ${sub}` : title}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 }, pressed && { backgroundColor: '#F0F4F2' }]}>
      <Icon name={icon} color={danger ? C.danger : C.emerald} />
      <View style={{ flex: 1 }}>
        <Txt v="h3" color={danger ? C.danger : C.ink} style={{ fontFamily: F.medium }}>{title}</Txt>
        {sub ? <Txt v="small">{sub}</Txt> : null}
      </View>
      {right ?? (onPress ? <Icon name="arrow" size={17} color={C.faint} /> : null)}
    </Pressable>
  );
  const Group = ({ children }: { children: React.ReactNode }) => <Card style={{ padding: 0, overflow: 'hidden' }}>{children}</Card>;
  const Sep = () => <View style={{ height: 1, backgroundColor: C.line, marginLeft: 52 }} />;

  return (
    <Screen>
      <Card tone="dark" style={{ padding: 18 }}>
        <Row gap={14}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="h2" color={C.noir}>{initials}</Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="h2" color={C.white} numberOfLines={1}>{user?.name}</Txt>
            <Txt v="small" color={C.onDark} numberOfLines={1}>@{user?.username} · {content.professions[user?.profession ?? ''] ?? user?.profession}</Txt>
          </View>
        </Row>
      </Card>

      <SectionTitle title="Learning" />
      <Group>
        <Item icon="inbox" title="My requests" sub={openCount ? `${openCount} open` : 'Advanced-course enrolment requests'} onPress={() => router.push('/requests')} />
        <Sep />
        <Item icon="user" title="Account details" sub="Name, username, email, profession, country" onPress={() => router.push('/profile')} />
        {Platform.OS !== 'web' ? (
          <>
            <Sep />
            <Item icon="spark" title="Request updates" sub={pushSupported() ? 'A notification when a request changes status' : 'Available in the installed app'}
              right={<Switch value={notif} onValueChange={toggleNotif} disabled={notifBusy || !pushSupported()} trackColor={{ true: C.vivid, false: '#CBD6D2' }} thumbColor={C.white} accessibilityLabel="Request updates" />} />
          </>
        ) : null}
      </Group>

      <SectionTitle title="Help and information" />
      <Group>
        <Item icon="mail" title="Email support" sub={content.platform.support}
          onPress={() => Linking.openURL(`mailto:${content.platform.support}?subject=${encodeURIComponent('Speranza Health app: help')}`)} />
        <Sep />
        <Item icon="shield" title="Privacy & disclaimer" onPress={() => openWeb(content.platform.privacy)} />
        <Sep />
        <Item icon="globe" title="speranzahealth.net" sub="The website" onPress={() => openWeb(`${content.platform.site}/en/`)} />
      </Group>

      <SectionTitle title="Session" />
      <Group>
        <Item icon="logout" title="Sign out" onPress={async () => { if (await confirm('Sign out?', 'You can sign in again at any time with your email and password.', 'Sign out', true)) signOut(); }} />
        <Sep />
        <Item icon="lock" title="Delete account" danger onPress={() => router.push('/delete-account')} />
      </Group>

      <Txt v="caption" style={{ textAlign: 'center', marginTop: 24 }}>Speranza Health · version {Constants.expoConfig?.version ?? '1.0.0'}</Txt>
    </Screen>
  );
}
