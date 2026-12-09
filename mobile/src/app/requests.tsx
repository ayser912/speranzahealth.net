import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { shortDate } from '@/lib/progress';
import { Card, Empty, Row, Screen, Txt } from '@/ui/kit';
import { C, statusLook } from '@/ui/theme';

/** «طلباتي»: the enrolment requests and their status (new → coordinating → confirmed / cancelled). */
export default function Requests() {
  const { user, refresh } = useAuth();
  const { content } = useContent();
  const [pulling, setPulling] = useState(false);
  const list = user?.requests ?? [];

  return (
    <Screen refresh={<RefreshControl refreshing={pulling} onRefresh={async () => { setPulling(true); await refresh(); setPulling(false); }} />}>
      <Txt v="small" style={{ marginBottom: 14 }}>Follow the status of your enrolment requests. Pull down to update.</Txt>
      {!list.length ? (
        <Empty title="No requests yet" text="Choose an advanced course and send an enrolment request." action="Browse advanced courses"
          onAction={() => router.navigate({ pathname: '/courses', params: { tab: 'advanced' } })} />
      ) : (
        <View style={{ gap: 12 }}>
          {list.map((r) => {
            const look = statusLook[r.status] ?? statusLook.new;
            return (
              <Card key={r.id}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt v="caption">{r.ref} · {shortDate(r.createdAt)}</Txt>
                  <View style={{ backgroundColor: look.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
                    <Txt v="caption" color={look.fg} style={{ fontFamily: 'Inter_600SemiBold' }}>{look.label}</Txt>
                  </View>
                </Row>
                <Txt v="h3" style={{ marginTop: 8 }}>{content.advanced.find((c) => c.id === r.course)?.title ?? r.course}</Txt>
                <Txt v="small">
                  {content.formats[r.format]?.title ?? r.format} · {content.audiences[r.audience] ?? r.audience}
                  {r.participants > 1 ? ` · ${r.participants} participants` : ''}
                </Txt>
                {r.status === 'new' || r.status === 'coordinating' ? (
                  <Txt v="small" color={C.ink} style={{ marginTop: 8 }}>The team will email you to confirm the price and dates.</Txt>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
