import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { shortDate } from '@/lib/progress';
import { Bullets, Button, Card, Empty, Icon, Notice, Pill, Row, Screen, SectionTitle, Steps, Txt } from '@/ui/kit';
import { C, statusLook } from '@/ui/theme';

const formatIcon: Record<string, string> = { recorded: 'play', live: 'globe', onsite: 'home' };

/** Advanced (paid) course: syllabus, formats and the enrolment request. No price; nothing is paid in the app. */
export default function AdvancedCourse() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content } = useContent();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const c = content.advanced.find((x) => x.id === id);
  if (!c) return <Screen><Empty icon="cap" title="Course not found" action="Advanced courses" onAction={() => router.back()} /></Screen>;
  const open = (user?.requests ?? []).filter((r) => r.course === c.id && (r.status === 'new' || r.status === 'coordinating' || r.status === 'confirmed'));

  return (
    <View style={{ flex: 1, backgroundColor: C.ivory }}>
      <Screen bottomInset={false} style={{ paddingBottom: 110 }}>
        <Row gap={8}><Pill label="Advanced course" tone="gold" icon="cap" /><Txt v="caption">English · Online or in person</Txt></Row>
        <Txt v="h1" style={{ marginTop: 12 }} accessibilityRole="header">{c.title}</Txt>
        <Txt v="lead" style={{ marginTop: 6 }}>{c.desc}</Txt>

        {open.length ? (
          <View style={{ marginTop: 16, gap: 8 }}>
            {open.map((r) => (
              <Notice key={r.id} tone="sage" icon="inbox" text={`Your request ${r.ref} (${shortDate(r.createdAt)}) is ${statusLook[r.status].label.toLowerCase()}.`} />
            ))}
          </View>
        ) : null}

        <SectionTitle title={c.includes.length ? 'Courses included' : 'Syllabus'} />
        {c.includes.length ? (
          <View style={{ gap: 10 }}>
            {c.includes.map((inc, i) => {
              const x = content.advanced.find((a) => a.id === inc);
              return (
                <Card key={inc} onPress={() => router.push({ pathname: '/advanced/[id]', params: { id: inc } })} style={{ paddingVertical: 14 }} accessibilityLabel={x?.title ?? inc}>
                  <Row gap={12}>
                    <Txt v="h3" color={C.goldInk}>{String(i + 1).padStart(2, '0')}</Txt>
                    <Txt v="h3" style={{ flex: 1 }}>{x?.title ?? inc}</Txt>
                    <Icon name="arrow" size={18} color={C.muted} />
                  </Row>
                </Card>
              );
            })}
          </View>
        ) : (
          <Card>
            {c.modules.map((m, i) => (
              <View key={m.code} style={{ paddingTop: i ? 14 : 0, marginTop: i ? 14 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                <Row align="flex-start" gap={12}>
                  <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt v="label" color={C.goldInk}>{m.code}</Txt>
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Txt v="h3">{m.title}</Txt>
                    {m.items?.length ? <Bullets items={m.items} color={C.muted} /> : null}
                  </View>
                </Row>
              </View>
            ))}
          </Card>
        )}

        <SectionTitle title="Formats" />
        <View style={{ gap: 10 }}>
          {Object.entries(content.formats).map(([k, f]) => (
            <Card key={k} style={{ paddingVertical: 14 }}>
              <Row align="flex-start" gap={12}>
                <Icon name={formatIcon[k] ?? 'book'} />
                <View style={{ flex: 1 }}>
                  <Txt v="h3">{f.title}</Txt>
                  <Txt v="small">{f.desc}</Txt>
                </View>
              </Row>
            </Card>
          ))}
        </View>

        <SectionTitle title="How it works" />
        <Steps items={[
          ['Request', 'Choose the format and who the training is for.'],
          ['We confirm', 'The team contacts you with the price and dates.'],
          ['Start learning', 'Recorded access, live sessions or on-site training.'],
        ]} />
        <View style={{ marginTop: 16 }}>
          <Notice tone="sage" icon="mail" text="Price: confirmed by the team after your request. Nothing is paid in the app." />
        </View>
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: insets.bottom + 12, backgroundColor: 'rgba(244,247,246,0.97)', borderTopWidth: 1, borderTopColor: C.line }}>
        <Button title="Request enrolment" kind="gold" icon="arrow" onPress={() => router.push({ pathname: '/enrol/[id]', params: { id: c.id } })} />
      </View>
    </View>
  );
}
