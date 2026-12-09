import { View } from 'react-native';
import { router } from 'expo-router';
import { useContent } from '@/lib/content';
import { Button, Card, IconTile, Pill, Row, Screen, SectionTitle, Steps, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** Wound-care community: what it offers, membership terms (Aissar's draft), how to join. Website's English copy. */
export default function Community() {
  const { content } = useContent();
  const c = content.community;
  return (
    <Screen>
      <Pill label={c.eyebrow} tone="sage" icon="team" />
      <Txt v="h1" style={{ marginTop: 12 }}>{c.h1}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{c.lead}</Txt>
      <Button title={c.join} kind="gold" style={{ marginTop: 16 }} onPress={() => router.push({ pathname: '/interest', params: { kind: 'community' } })} />

      <SectionTitle title={c.offerH} />
      <View style={{ gap: 10 }}>
        {c.offer.map(([icon, h, p]) => (
          <Card key={h} style={{ paddingVertical: 14 }}>
            <Row align="flex-start" gap={12}>
              <IconTile name={icon} size={38} />
              <View style={{ flex: 1 }}><Txt v="h3">{h}</Txt><Txt v="small">{p}</Txt></View>
            </Row>
          </Card>
        ))}
      </View>

      <SectionTitle title={c.rulesH} />
      <Txt v="small" style={{ marginBottom: 10 }}>{c.rulesLead}</Txt>
      <Card>
        {c.rules.map(([h, p], i) => (
          <View key={h} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Row align="flex-start" gap={10}>
              <Txt v="label" color={C.emerald}>{i + 1}.</Txt>
              <View style={{ flex: 1 }}><Txt v="label">{h}</Txt><Txt v="small" color={C.ink}>{p}</Txt></View>
            </Row>
          </View>
        ))}
      </Card>

      <SectionTitle title={c.howH} />
      <Steps items={c.how} />

      <Card tone="sage" style={{ marginTop: 22 }}>
        <Txt v="h2">{c.formH}</Txt>
        <Txt v="small" color={C.ink} style={{ marginTop: 6, marginBottom: 14 }}>{c.formP}</Txt>
        <Button title={c.submit} onPress={() => router.push({ pathname: '/interest', params: { kind: 'community' } })} />
      </Card>

      <Card tone="dark" style={{ marginTop: 14 }}>
        <Txt v="h3" color={C.white}>{c.toolH}</Txt>
        <Txt v="small" color={C.onDark} style={{ marginTop: 4, marginBottom: 12 }}>{c.toolP}</Txt>
        <Button title={c.tool} kind="mint" small style={{ alignSelf: 'flex-start' }} onPress={() => router.navigate('/report')} />
      </Card>
    </Screen>
  );
}
