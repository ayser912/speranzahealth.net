import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useContent } from '@/lib/content';
import { openReading } from '@/lib/links';
import { shortDate } from '@/lib/progress';
import { Button, Card, Empty, Icon, IconTile, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** One video topic: its videos (open in the player), or "coming soon" with the course and the related reading. */
export default function Topic() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content } = useContent();
  const t = content.videos.topics.find((x) => x.id === id);
  if (!t) return <Screen><Empty icon="reel" title="Topic not found" action="All videos" onAction={() => router.back()} /></Screen>;
  const list = content.videos.list.filter((v) => v.topic === t.id);

  return (
    <Screen>
      <Stack.Screen options={{ title: t.title }} />
      <IconTile name={t.icon} size={52} />
      <Txt v="h1" style={{ marginTop: 12 }}>{t.title}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{t.desc}</Txt>

      <SectionTitle title="Videos" />
      {list.length ? (
        <View style={{ gap: 10 }}>
          {list.map((v) => (
            <Card key={v.code} onPress={() => router.push({ pathname: '/player', params: { embed: v.embed, title: v.title, platform: v.platform } })} accessibilityLabel={`Play: ${v.title}`}>
              <Row gap={12}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.noir, alignItems: 'center', justifyContent: 'center' }}><Icon name="play" color={C.mint} size={20} /></View>
                <View style={{ flex: 1 }}>
                  <Txt v="h3">{v.title}</Txt>
                  <Txt v="caption">{v.platform === 'youtube' ? 'YouTube' : 'Instagram'}{v.date ? ` · ${shortDate(v.date)}` : ''}</Txt>
                </View>
              </Row>
            </Card>
          ))}
        </View>
      ) : (
        <Card tone="sage">
          <Txt v="h3">Coming soon</Txt>
          <Txt v="small" color={C.ink} style={{ marginTop: 4, marginBottom: 12 }}>{content.videos.copy.libP}</Txt>
          <Button title={content.videos.copy.book} small kind="gold" onPress={() => router.navigate({ pathname: '/courses', params: { tab: 'advanced' } })} style={{ alignSelf: 'flex-start' }} />
        </Card>
      )}

      {t.related ? (
        <>
          <SectionTitle title="Related reading" />
          <Card onPress={() => openReading(t.related!)} accessibilityLabel={`Read: ${t.related.label}`}>
            <Row gap={12}><Icon name="book" /><Txt v="h3" style={{ flex: 1 }}>{t.related.label}</Txt><Icon name={t.related.screen ? 'arrow' : 'external'} size={18} color={C.muted} /></Row>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
