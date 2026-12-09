import { View } from 'react-native';
import { router } from 'expo-router';
import { useContent } from '@/lib/content';
import { sectionFilled, useReport } from '@/lib/report';
import { confirm } from '@/lib/confirm';
import { Bullets, Button, Card, IconTile, Row, Screen, SectionTitle, Steps, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/**
 * Wound report tool (start screen). The privacy lines describe what this app does (checked against
 * src/lib/report.tsx and report-builder.tsx): entries stay in memory, nothing is sent or saved, the photo is never
 * uploaded, the PDF is made on the phone and deleted from the app after it is shared. The app has no analytics.
 */
export default function Report() {
  const { content } = useContent();
  const { values, photo, reset } = useReport();
  const t = content.report.copy;
  const started = !!photo || content.report.sections.some((s) => sectionFilled(s, values, photo));

  return (
    <Screen>
      <Txt v="eyebrow">{t.eyebrow}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{t.h1}</Txt>
      <Txt v="lead" style={{ marginTop: 6 }}>{t.lead}</Txt>

      <Card tone="dark" style={{ marginTop: 18, padding: 20 }}>
        <Row gap={14}>
          <IconTile name="doc" tone="dark" size={48} />
          <View style={{ flex: 1 }}>
            <Txt v="h3" color={C.white}>{t.dlgTitle}</Txt>
            <Txt v="small" color={C.onDark}>One section at a time, then the report ready to share as PDF, print or copy.</Txt>
          </View>
        </Row>
        <Button title={started ? 'Continue the report' : t.start} kind="mint" style={{ marginTop: 16 }} icon="arrow" onPress={() => router.push('/report-builder')} />
        {started ? (
          <Button title={t.clear} kind="ghost" small style={{ marginTop: 6, alignSelf: 'center' }}
            onPress={async () => { if (await confirm(t.clear, t.confirmClear, t.clear, true)) reset(); }} />
        ) : null}
      </Card>

      <SectionTitle title={t.howH} />
      <Steps items={[
        ['Fill in what you need', 'Every field is optional; empty fields are left out of the report.'],
        ['Create the report', 'The report appears organised by section, with the calculations.'],
        ['Share, print or copy', 'Save it as a PDF, print it, or copy the text.'],
      ]} />

      <Card tone="sage" style={{ marginTop: 22 }}>
        <Txt v="h3">Privacy: everything stays on your phone</Txt>
        <View style={{ marginTop: 10 }}>
          <Bullets items={[
            'Your entries stay in the app’s memory only: nothing is sent over the internet and nothing is saved. They are cleared when you close the app or clear the form.',
            'The photo is taken or chosen on your phone and placed only inside the report. It is never uploaded.',
            'The PDF is created on your phone, and you choose where to share or save it.',
            'Use a code instead of the patient’s name, and do not add identifying photos.',
          ]} />
        </View>
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Txt v="label">{t.noteH}</Txt>
        <Txt v="small" color={C.ink} style={{ marginTop: 4 }}>{t.note}</Txt>
      </Card>
    </Screen>
  );
}
