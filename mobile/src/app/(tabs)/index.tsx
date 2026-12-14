import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { doneCount, firstName, nextCourse, stateOf, shortDate } from '@/lib/progress';
import { Avatar, Button, Card, Icon, IconTile, Logo, Pill, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { Pressable } from 'react-native';
import { ProgressRing } from '@/ui/ProgressRing';
import { C, R, statusLook } from '@/ui/theme';

/** Overview: progress, continue learning, every part of Education and training, latest request. */
export default function Home() {
  const { user, refresh } = useAuth();
  const { content, refresh: refreshContent } = useContent();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [pulling, setPulling] = useState(false);
  const onPull = useCallback(async () => { setPulling(true); await Promise.all([refresh(), refreshContent()]); setPulling(false); }, [refresh, refreshContent]);

  const total = content.free.length;
  const done = doneCount(content.free, user);
  const next = nextCourse(content.free, user);
  const latest = user?.requests?.[0];

  const tiles: { icon: string; title: string; sub: string; go: () => void; tone?: 'gold' }[] = [
    { icon: 'book', title: 'Free courses', sub: `${total} short courses`, go: () => router.navigate({ pathname: '/courses', params: { tab: 'free' } }) },
    { icon: 'cap', title: 'Advanced courses', sub: `${content.advanced.length} in-depth courses`, go: () => router.navigate({ pathname: '/courses', params: { tab: 'advanced' } }), tone: 'gold' },
    { icon: 'reel', title: 'Educational videos', sub: `${content.videos.topics.length} topics`, go: () => router.navigate('/videos') },
    { icon: 'doc', title: 'Wound report tool', sub: 'Structured report, PDF', go: () => router.navigate('/report') },
    { icon: 'award', title: 'ABWM exam preparation', sub: 'CWS®, CWCA®, CWSP®', go: () => router.push('/abwm'), tone: 'gold' },
    { icon: 'team', title: 'Wound-care community', sub: 'Chat rooms', go: () => router.navigate('/rooms') },
  ];

  return (
    <Screen pad={false} refresh={<RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={C.mint} />}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[st.hero, { paddingTop: insets.top + 16 }]}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Logo light width={132} />
          <Pressable onPress={() => router.push('/account')} accessibilityRole="button" accessibilityLabel="Your profile and account" hitSlop={8}>
            <Avatar uri={user?.avatar} name={user?.name} size={42} ring={C.mint} />
          </Pressable>
        </Row>
        <View style={{ marginTop: 18 }}><Pill label="Education and training" tone="dark" /></View>
        <Txt v="h1" color={C.white} style={{ marginTop: 12 }}>Hello, {firstName(user?.name)}</Txt>
        <Txt v="body" color={C.onDark} style={{ marginTop: 4 }}>Continue your wound-care learning.</Txt>
      </View>

      <View style={{ paddingHorizontal: 18, marginTop: -54 }}>
        <Card style={{ padding: 18 }}>
          <Row gap={16}>
            <ProgressRing done={done} total={total} size={88} />
            <View style={{ flex: 1 }}>
              <Txt v="eyebrow">Your progress</Txt>
              <Txt v="h2" style={{ marginTop: 4 }}>{done} of {total} free courses</Txt>
              <Txt v="small">completed</Txt>
            </View>
          </Row>
          {next ? (
            <View style={st.next}>
              <IconTile name={next.icon} size={42} />
              <View style={{ flex: 1 }}>
                <Txt v="caption">{stateOf(user, next.id) === 'started' ? 'Continue learning' : 'Start next'}</Txt>
                <Txt v="h3" numberOfLines={2}>{next.title}</Txt>
              </View>
              <Button title="Open" small onPress={() => router.push({ pathname: '/course/[id]', params: { id: next.id } })} />
            </View>
          ) : (
            <View style={st.next}><Icon name="award" color={C.goldInk} /><Txt v="h3" style={{ flex: 1 }}>You have completed every free course. Well done!</Txt></View>
          )}
        </Card>
      </View>

      <View style={{ paddingHorizontal: 18 }}>
        <SectionTitle title="Education and training" />
        <View style={st.grid}>
          {tiles.map((t) => (
            <Card key={t.title} onPress={t.go} style={st.tile} accessibilityLabel={`${t.title}. ${t.sub}`}>
              <IconTile name={t.icon} tone={t.tone === 'gold' ? 'gold' : 'sage'} size={40} />
              <Txt v="h3" style={{ marginTop: 12 }}>{t.title}</Txt>
              <Txt v="small" numberOfLines={1}>{t.sub}</Txt>
            </Card>
          ))}
        </View>

        {latest ? (
          <>
            <SectionTitle title="Latest request" action="All requests" onAction={() => router.push('/requests')} />
            <Card onPress={() => router.push('/requests')} accessibilityLabel={`Request ${latest.ref}`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt v="caption">{latest.ref} · {shortDate(latest.createdAt)}</Txt>
                <View style={[st.status, { backgroundColor: statusLook[latest.status]?.bg }]}>
                  <Txt v="caption" color={statusLook[latest.status]?.fg} style={{ fontFamily: 'Inter_600SemiBold' }}>{statusLook[latest.status]?.label}</Txt>
                </View>
              </Row>
              <Txt v="h3" style={{ marginTop: 6 }}>{content.advanced.find((c) => c.id === latest.course)?.title ?? latest.course}</Txt>
              <Txt v="small">{content.formats[latest.format]?.title}</Txt>
            </Card>
          </>
        ) : null}

        <Card tone="dark" style={{ marginTop: 22, padding: 20 }}>
          <Pill label="ABWM" tone="dark" icon="award" />
          <Txt v="h2" color={C.white} style={{ marginTop: 10 }}>Preparing for the American Board wound exam?</Txt>
          <Txt v="small" color={C.onDark} style={{ marginTop: 6 }} numberOfLines={4}>{content.abwm.card ?? content.abwm.lead}</Txt>
          <Button title="See the programme" kind="mint" small style={{ marginTop: 14, alignSelf: 'flex-start' }} onPress={() => router.push('/abwm')} />
        </Card>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.noir, paddingHorizontal: 20, paddingBottom: 76, borderBottomLeftRadius: R.xl, borderBottomRightRadius: R.xl },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', flexGrow: 1, padding: 14, minHeight: 128 },
  status: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
});
