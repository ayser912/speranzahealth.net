import { useCallback, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { chatRooms, when, type Room } from '@/lib/chat';
import { Card, Empty, IconTile, Notice, Row, Screen, SectionTitle, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** Community tab: the chat rooms of the wound-care community, with the rules and the membership terms. */
export default function Rooms() {
  const { token } = useAuth();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pulling, setPulling] = useState(false);

  const load = useCallback(async () => {
    const r = await chatRooms(token);
    if (r.ok) { setRooms(r.data.rooms); setBlocked(r.data.blocked); setFailed(false); } else setFailed(true);
  }, [token]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen refresh={<RefreshControl refreshing={pulling} onRefresh={async () => { setPulling(true); await load(); setPulling(false); }} tintColor={C.emerald} />}>
      <Txt v="lead">Talk with other registered healthcare professionals: questions, cases, the latest updates.</Txt>
      <View style={{ marginTop: 12, gap: 8 }}>
        <Notice tone="sage" icon="shield" text="Never share anything that identifies a patient: no faces, names, dates of birth, record numbers or tattoos. Photos must be de-identified. Be respectful; posts are not medical advice." />
        {blocked ? <Notice tone="danger" icon="lock" text="Your account can read the rooms but cannot post. Email support if you think this is a mistake." /> : null}
      </View>

      <SectionTitle title="Chat rooms" />
      {failed && !rooms ? (
        <Empty icon="chat" title="Could not load the rooms" text="Check your internet connection and try again." action="Try again" onAction={load} />
      ) : (
        <View style={{ gap: 10 }}>
          {(rooms ?? []).map((r) => (
            <Card key={r.id} onPress={() => router.push({ pathname: '/room/[id]', params: { id: r.id, title: r.title } })} accessibilityLabel={`${r.title}. ${r.desc}`} style={{ paddingVertical: 14 }}>
              <Row align="flex-start" gap={12}>
                <IconTile name={r.icon} size={42} tone={r.id === 'exam-prep' ? 'gold' : 'sage'} />
                <View style={{ flex: 1 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Txt v="h3" style={{ flex: 1 }} numberOfLines={1}>{r.title}</Txt>
                    {r.last ? <Txt v="caption">{when(r.last.at)}</Txt> : null}
                  </Row>
                  <Txt v="small" numberOfLines={1}>{r.last ? `${r.last.name}: ${r.last.text}` : r.desc}</Txt>
                </View>
              </Row>
            </Card>
          ))}
        </View>
      )}

      <SectionTitle title="About the community" />
      <Card onPress={() => router.push('/community')} accessibilityLabel="Membership terms and what the community offers">
        <Row gap={12}>
          <IconTile name="team" size={40} />
          <View style={{ flex: 1 }}>
            <Txt v="h3">Membership terms</Txt>
            <Txt v="small">What the community offers and how it works</Txt>
          </View>
        </Row>
      </Card>
    </Screen>
  );
}
