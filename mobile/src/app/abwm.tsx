import { View } from 'react-native';
import { router } from 'expo-router';
import { useContent } from '@/lib/content';
import { openWeb } from '@/lib/links';
import { shortDate } from '@/lib/progress';
import { Bullets, Button, Card, Icon, IconTile, Notice, Pill, Row, Screen, SectionTitle, Steps, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/**
 * ABWM exam preparation: the website's English copy (facts checked on abwmcertified.org; the date is shown).
 * The programme is independent of ABWM; the notice says so, as on the website.
 */
export default function Abwm() {
  const { content } = useContent();
  const a = content.abwm;
  return (
    <Screen>
      <Pill label={a.eyebrow} tone="gold" icon="award" />
      <Txt v="h1" style={{ marginTop: 12 }}>{a.h1}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{a.lead}</Txt>
      <Button title={a.register} kind="gold" style={{ marginTop: 16 }} onPress={() => router.push({ pathname: '/interest', params: { kind: 'abwm' } })} />

      <SectionTitle title={a.whyH} />
      <View style={{ gap: 10 }}>
        {a.why.map(([icon, h, p]) => (
          <Card key={h} style={{ paddingVertical: 14 }}>
            <Row align="flex-start" gap={12}>
              <IconTile name={icon} size={38} tone="gold" />
              <View style={{ flex: 1 }}><Txt v="h3">{h}</Txt><Txt v="small">{p}</Txt></View>
            </Row>
          </Card>
        ))}
      </View>

      <SectionTitle title={a.certsH} />
      <View style={{ gap: 10 }}>
        {a.certs.map((c) => (
          <Card key={c.code}>
            <Txt v="h2" color={C.emerald}>{c.code}</Txt>
            <Txt v="caption" style={{ marginBottom: 8 }}>{c.full}</Txt>
            <Txt v="small" color={C.ink} style={{ marginBottom: 10 }}>{c.who}</Txt>
            <Bullets items={c.list} color={C.muted} />
          </Card>
        ))}
      </View>
      <View style={{ marginTop: 12 }}><Notice tone="sage" icon="clock" text={a.candidate} /></View>

      <SectionTitle title={a.detailsH} />
      <Card>
        {a.details.map(([k, v], i) => (
          <View key={k} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Txt v="label">{k}</Txt>
            <Txt v="small" color={C.ink}>{v}</Txt>
          </View>
        ))}
      </Card>
      <Txt v="caption" style={{ marginTop: 10 }}>{a.source} {shortDate(a.checked)}. {a.sourceTail}</Txt>
      <Button title={a.sourceLink} kind="ghost" small icon="external" onPress={() => openWeb(a.eligibilityUrl)} style={{ alignSelf: 'flex-start' }} />

      <SectionTitle title={a.progH} />
      <Card><Bullets items={a.prog} /></Card>
      <Txt v="small" style={{ marginTop: 10 }}>{a.progBy}</Txt>
      <Button title={a.verify} kind="ghost" small icon="external" onPress={() => openWeb(a.verifyUrl)} style={{ alignSelf: 'flex-start' }} />

      <SectionTitle title={a.stepsH} />
      <Steps items={a.steps} />

      <Card tone="gold" style={{ marginTop: 22 }}>
        <Row gap={10}><Icon name="award" color={C.goldInk} /><Txt v="h2" style={{ flex: 1 }}>{a.regH}</Txt></Row>
        <Txt v="small" color={C.ink} style={{ marginTop: 6, marginBottom: 14 }}>{a.regP}</Txt>
        <Button title={a.submit} kind="primary" onPress={() => router.push({ pathname: '/interest', params: { kind: 'abwm' } })} />
      </Card>
      <Txt v="caption" style={{ marginTop: 14 }}>{a.independent}</Txt>
    </Screen>
  );
}
