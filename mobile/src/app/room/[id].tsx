import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { chatDelete, chatError, chatPage, chatReport, chatSend, when, type Message } from '@/lib/chat';
import { confirm, inform } from '@/lib/confirm';
import { pickPhoto } from '@/lib/photo';
import { useContent } from '@/lib/content';
import { Avatar, Empty, Icon, Txt } from '@/ui/kit';
import { C, F, R } from '@/ui/theme';

const POLL_MS = 4000;
const PRIVACY = 'Make sure the photo shows nothing that identifies a patient: no face, name, date of birth, record number, wristband or tattoo. Photos are visible to every registered member.';

/** One chat room: newest messages at the bottom, new ones every few seconds, older ones on scroll up. */
export default function RoomScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { token, user } = useAuth();
  const { content } = useContent();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Message[]>([]); // newest first (the list is inverted)
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [loadingOld, setLoadingOld] = useState(false);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<{ base64: string; uri: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const newest = useRef<string | undefined>(undefined);

  const merge = useCallback((incoming: Message[], atTop: boolean) => {
    setList((cur) => {
      const seen = new Set(cur.map((m) => m.id));
      const add = incoming.filter((m) => !seen.has(m.id));
      const next = atTop ? [...add, ...cur] : [...cur, ...add];
      if (next[0]) newest.current = next[0].createdAt;
      return next;
    });
  }, []);

  const first = useCallback(async () => {
    const r = await chatPage(token, id);
    if (r.ok) { setList(r.data.messages); setMore(r.data.more); newest.current = r.data.messages[0]?.createdAt; }
    setLoading(false);
  }, [token, id]);

  const poll = useCallback(async () => {
    if (!newest.current) { await first(); return; }
    const r = await chatPage(token, id, { after: newest.current });
    if (r.ok && r.data.messages.length) merge(r.data.messages, true);
  }, [token, id, first, merge]);

  useEffect(() => { first(); }, [first]);
  // New messages every few seconds while the room is on screen and the app is open.
  useFocusEffect(useCallback(() => {
    let active = AppState.currentState === 'active';
    const t = setInterval(() => { if (active) poll(); }, POLL_MS);
    const sub = AppState.addEventListener('change', (st) => { active = st === 'active'; if (active) poll(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [poll]));

  async function older() {
    if (!more || loadingOld || !list.length) return;
    setLoadingOld(true);
    const r = await chatPage(token, id, { before: list[list.length - 1].createdAt });
    if (r.ok) { merge(r.data.messages, false); setMore(r.data.more); }
    setLoadingOld(false);
  }

  async function addPhoto() {
    const go = async (camera: boolean) => { const p = await pickPhoto({ camera }); if (p) setPhoto(p); };
    if (Platform.OS === 'web') return go(false);
    Alert.alert('Add a photo', PRIVACY, [
      { text: 'Take photo', onPress: () => go(true) },
      { text: 'Choose from library', onPress: () => go(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function send() {
    const body = text.trim();
    if ((!body && !photo) || sending) return;
    if (photo && !(await confirm('Send this photo?', PRIVACY, 'Send'))) return;
    setSending(true);
    const r = await chatSend(token, id, { text: body, ...(photo ? { image: photo.base64, privacy: true } : {}) });
    setSending(false);
    if (r.ok && r.data.message) { merge([r.data.message], true); setText(''); setPhoto(null); }
    else inform('Not sent', chatError(r.data.error));
  }

  function actions(m: Message) {
    const del = async () => {
      if (!(await confirm('Delete this message?', 'It is removed for everyone.', 'Delete', true))) return;
      const r = await chatDelete(token, m.id);
      if (r.ok) setList((cur) => cur.filter((x) => x.id !== m.id));
    };
    const rep = async () => {
      if (!(await confirm('Report this message?', 'The Speranza team will review it. Report anything that identifies a patient, is disrespectful, advertising or unsafe advice.', 'Report', true))) return;
      const r = await chatReport(token, m.id, 'Reported from the app');
      if (r.ok) { setList((cur) => cur.map((x) => (x.id === m.id ? { ...x, reported: true } : x))); inform('Thank you', 'The team will review this message.'); }
    };
    if (m.mine) return del();
    if (m.reported) return inform('Already reported', 'The team will review this message.');
    return rep();
  }

  const canSend = (!!text.trim() || !!photo) && !sending && !user?.chatBlocked;

  const renderItem = ({ item: m, index }: { item: Message; index: number }) => {
    const older_ = list[index + 1];
    const grouped = older_ && older_.username === m.username && Date.parse(m.createdAt) - Date.parse(older_.createdAt) < 5 * 60000;
    return (
      <View style={[st.row, m.mine && { justifyContent: 'flex-end' }, { marginTop: grouped ? 3 : 12 }]}>
        {!m.mine ? <View style={{ width: 34 }}>{!grouped ? <Avatar uri={m.avatar} name={m.name} size={34} /> : null}</View> : null}
        <Pressable onLongPress={() => actions(m)} delayLongPress={350} style={[st.bubble, m.mine ? st.mine : st.theirs]}
          accessibilityLabel={`${m.mine ? 'You' : m.name}, ${when(m.createdAt, true)}. ${m.text}${m.photo ? '. Photo' : ''}`} accessibilityHint={m.mine ? 'Long press to delete' : 'Long press to report'}>
          {!m.mine && !grouped ? (
            <Txt v="caption" color={C.emerald} numberOfLines={1} style={{ fontFamily: F.semi, marginBottom: 2 }}>
              {m.name}<Txt v="caption"> · {content.professions[m.profession] ?? m.profession}</Txt>
            </Txt>
          ) : null}
          {m.photo ? (
            <Pressable onPress={() => setViewer(m.photo)} accessibilityRole="imagebutton" accessibilityLabel="Open photo">
              <Image source={{ uri: m.photo }} style={st.photo} resizeMode="cover" />
            </Pressable>
          ) : null}
          {m.text ? <Txt v="body" color={m.mine ? C.white : C.ink} selectable>{m.text}</Txt> : null}
          <Txt v="caption" color={m.mine ? '#BFE9DB' : C.faint} style={{ alignSelf: 'flex-end', marginTop: 2, fontSize: 11 }}>{when(m.createdAt, true)}</Txt>
        </Pressable>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ivory }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen options={{ title: title || 'Chat room' }} />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.emerald} /></View>
      ) : (
        <FlatList
          data={list}
          inverted={list.length > 0}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, flexGrow: 1 }}
          onEndReached={older}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingOld ? <ActivityIndicator color={C.emerald} style={{ margin: 12 }} /> : undefined}
          ListEmptyComponent={<Empty icon="chat" title="No messages yet" text="Start the conversation. Remember: nothing that identifies a patient." />}
          keyboardShouldPersistTaps="handled"
        />
      )}

      {user?.chatBlocked ? (
        <View style={[st.bar, { paddingBottom: insets.bottom + 10 }]}><Txt v="small" style={{ textAlign: 'center', flex: 1 }}>Your account cannot post in the chat rooms.</Txt></View>
      ) : (
        <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 8) + 4 }]}>
          {photo ? (
            <View style={st.preview}>
              <Image source={{ uri: photo.uri }} style={{ width: 56, height: 56, borderRadius: 8 }} />
              <Txt v="small" style={{ flex: 1 }}>Photo ready. De-identified only.</Txt>
              <Pressable onPress={() => setPhoto(null)} accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={10}><Txt v="label" color={C.danger}>Remove</Txt></Pressable>
            </View>
          ) : null}
          <View style={st.inputRow}>
            <Pressable onPress={addPhoto} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Add a photo" hitSlop={6}>
              <Icon name="image" size={22} color={C.emerald} />
            </Pressable>
            <TextInput
              value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={C.faint}
              multiline maxLength={2000} style={st.input} accessibilityLabel="Message"
            />
            <Pressable onPress={send} disabled={!canSend} style={[st.send, !canSend && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel="Send">
              {sending ? <ActivityIndicator color={C.white} size="small" /> : <Icon name="arrow" size={20} color={C.white} width={2.2} />}
            </Pressable>
          </View>
        </View>
      )}

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={st.viewer} onPress={() => setViewer(null)} accessibilityRole="button" accessibilityLabel="Close photo">
          {viewer ? <Image source={{ uri: viewer }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
          <Txt v="label" color={C.white} style={{ marginTop: 16 }}>Tap to close</Txt>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  mine: { backgroundColor: C.emerald, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: C.white, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderBottomLeftRadius: 4 },
  photo: { width: 220, height: 220, borderRadius: 10, marginVertical: 4, backgroundColor: C.sage },
  bar: { backgroundColor: C.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, paddingHorizontal: 10, paddingTop: 8 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  iconBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 44, maxHeight: 130, backgroundColor: C.ivory, borderRadius: R.md, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontFamily: F.regular, fontSize: 15.5, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.emerald, alignItems: 'center', justifyContent: 'center' },
  viewer: { flex: 1, backgroundColor: 'rgba(7,26,22,0.96)', alignItems: 'center', justifyContent: 'center', padding: 16 },
});
