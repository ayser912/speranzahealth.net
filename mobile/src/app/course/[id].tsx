import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { stateLabel, stateOf } from '@/lib/progress';
import { openReading } from '@/lib/links';
import { errorText } from '@/lib/api';
import { Bullets, Button, Card, Empty, Icon, IconTile, Notice, Pill, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { VideoFrame } from '@/ui/VideoFrame';
import { C } from '@/ui/theme';

/** A free course, LMS style: lecture, what you will learn, reading, progress. English only. */
export default function FreeCourse() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content } = useContent();
  const { user, setProgress } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const i = content.free.findIndex((c) => c.id === id);
  const c = content.free[i];
  const state = stateOf(user, id);

  // Opening a course marks it as started (as on the website portal).
  useEffect(() => { if (c && state === 'new') setProgress(c.id); }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Screen><Empty icon="book" title="Course not found" text="This course is no longer in the list." action="All courses" onAction={() => router.back()} /></Screen>;
  const next = content.free[i + 1];

  async function toggle() {
    setBusy(true); setError('');
    const r = await setProgress(c.id, state !== 'done');
    setBusy(false);
    if (!r.ok) setError(errorText(r.data.error));
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: `Free course ${i + 1} of ${content.free.length}` }} />
      <Row gap={12}>
        <IconTile name={c.icon} size={48} />
        <Pill label="Free course" tone="sage" />
      </Row>
      <Txt v="h1" style={{ marginTop: 14 }} accessibilityRole="header">{c.title}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{c.desc}</Txt>

      <SectionTitle title="Lecture" />
      {c.video?.youtubeId ? (
        <VideoFrame embed={`https://www.youtube-nocookie.com/embed/${c.video.youtubeId}`} title={c.title} />
      ) : (
        <Card tone="sage">
          <Row align="flex-start" gap={12}>
            <Icon name="clock" />
            <View style={{ flex: 1 }}>
              <Txt v="h3">Video lecture coming soon</Txt>
              <Txt v="small" color={C.ink}>This lecture is being recorded and will appear here once published. Start with the reading in the meantime.</Txt>
            </View>
          </Row>
        </Card>
      )}

      <SectionTitle title="What you will learn" />
      <Card><Bullets items={c.learn} /></Card>

      {c.read.length ? (
        <>
          <SectionTitle title="Reading" />
          <View style={{ gap: 10 }}>
            {c.read.map((r) => (
              <Card key={r.url} onPress={() => openReading(r)} accessibilityLabel={`Read: ${r.label}`} style={{ paddingVertical: 14 }}>
                <Row gap={12}>
                  <Icon name={r.screen ? 'doc' : 'book'} />
                  <Txt v="h3" style={{ flex: 1 }}>{r.label}</Txt>
                  <Icon name={r.screen ? 'arrow' : 'external'} size={18} color={C.muted} />
                </Row>
              </Card>
            ))}
          </View>
        </>
      ) : null}

      <SectionTitle title="Your progress" />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt v="h3">{stateLabel[state]}</Txt>
          {state === 'done' ? <Icon name="check" size={22} color={C.emerald} width={2.4} /> : null}
        </Row>
        <Txt v="small" style={{ marginTop: 4, marginBottom: 14 }}>Mark the course as complete when you have finished the lecture and the reading.</Txt>
        {error ? <View style={{ marginBottom: 12 }}><Notice text={error} tone="danger" /></View> : null}
        <Button title={state === 'done' ? 'Mark as not complete' : 'Mark as complete'} kind={state === 'done' ? 'secondary' : 'primary'} icon="check" onPress={toggle} loading={busy} />
      </Card>

      {next ? (
        <Card style={{ marginTop: 16 }} onPress={() => router.replace({ pathname: '/course/[id]', params: { id: next.id } })} accessibilityLabel={`Next course: ${next.title}`}>
          <Row gap={12}>
            <View style={{ flex: 1 }}><Txt v="caption">Next course</Txt><Txt v="h3">{next.title}</Txt></View>
            <Icon name="arrow" color={C.emerald} />
          </Row>
        </Card>
      ) : null}
    </Screen>
  );
}
