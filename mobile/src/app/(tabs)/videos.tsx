import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useContent } from '@/lib/content';
import { Button, Card, Icon, IconTile, Pill, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** Educational videos for healthcare professionals, by topic (copy from the website's professionals' videos page). */
export default function Videos() {
  const { content } = useContent();
  const v = content.videos;
  const count = (id: string) => v.list.filter((x) => x.topic === id).length;

  return (
    <Screen>
      <Txt v="eyebrow">{v.copy.eyebrow}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{v.copy.h1}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{v.copy.lead}</Txt>

      <View style={{ gap: 10, marginTop: 18 }}>
        {v.copy.pitch.map(([icon, text]) => (
          <Row key={text} gap={12} align="flex-start">
            <IconTile name={icon} size={36} tone="gold" />
            <Txt style={{ flex: 1, marginTop: 6 }}>{text}</Txt>
          </Row>
        ))}
      </View>

      <SectionTitle title={v.copy.libH} />
      <Txt v="small" style={{ marginBottom: 14 }}>{v.copy.libP}</Txt>
      <View style={st.grid}>
        {v.topics.map((t) => {
          const n = count(t.id);
          return (
            <Card key={t.id} style={st.tile} onPress={() => router.push({ pathname: '/topic/[id]', params: { id: t.id } })} accessibilityLabel={`${t.title}. ${n ? `${n} videos` : 'Coming soon'}`}>
              <IconTile name={t.icon} size={40} />
              <Txt v="h3" style={{ marginTop: 12 }} numberOfLines={3}>{t.title}</Txt>
              <View style={{ marginTop: 8 }}>{n ? <Pill label={`${n} video${n > 1 ? 's' : ''}`} icon="play" /> : <Pill label="Coming soon" tone="grey" />}</View>
            </Card>
          );
        })}
      </View>

      <Card tone="dark" style={{ marginTop: 22, padding: 20 }}>
        <Txt v="h2" color={C.white}>{v.copy.bandH}</Txt>
        <Txt v="small" color={C.onDark} style={{ marginTop: 6 }}>{v.copy.bandP}</Txt>
        <Button title={v.copy.book} kind="mint" small icon="cap" style={{ marginTop: 14, alignSelf: 'flex-start' }}
          onPress={() => router.navigate({ pathname: '/courses', params: { tab: 'advanced' } })} />
      </Card>
      <Card onPress={() => router.push('/abwm')} style={{ marginTop: 12 }} accessibilityLabel={v.copy.abwm}>
        <Row gap={12}><Icon name="award" color={C.goldInk} /><Txt v="h3" style={{ flex: 1 }}>{v.copy.abwm}</Txt><Icon name="arrow" size={18} color={C.muted} /></Row>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', flexGrow: 1, padding: 14, minHeight: 150 },
});
