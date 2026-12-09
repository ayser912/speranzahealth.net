import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, TextInput, View, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { stateLabel, stateOf, type CourseState } from '@/lib/progress';
import { Card, Chips, Icon, IconTile, Notice, Pill, Row, Screen, Segmented, Txt } from '@/ui/kit';
import { C, F, R } from '@/ui/theme';

/** Free courses and advanced courses, always shown apart (mint = free, gold = advanced), as on the website. */
export default function Courses() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(params.tab === 'advanced' ? 'advanced' : 'free');
  useEffect(() => { if (params.tab === 'advanced' || params.tab === 'free') setTab(params.tab); }, [params.tab]);
  const { user, refresh } = useAuth();
  const { content, refresh: refreshContent } = useContent();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');
  const [pulling, setPulling] = useState(false);

  const filters: Record<string, CourseState | null> = { All: null, 'Not started': 'new', 'In progress': 'started', Completed: 'done' };
  const free = useMemo(() => content.free.filter((c) => {
    const f = filters[filter];
    if (f && stateOf(user, c.id) !== f) return false;
    const s = q.trim().toLowerCase();
    return !s || c.title.toLowerCase().includes(s) || c.desc.toLowerCase().includes(s);
  }), [content, user, q, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen refresh={<RefreshControl refreshing={pulling} onRefresh={async () => { setPulling(true); await Promise.all([refresh(), refreshContent()]); setPulling(false); }} />}>
      <Segmented value={tab} onChange={setTab} items={[{ value: 'free', label: `Free · ${content.free.length}` }, { value: 'advanced', label: `Advanced · ${content.advanced.length}` }]} />

      {tab === 'free' ? (
        <>
          <Txt v="small" style={{ marginTop: 14 }}>{content.free.length} short courses, free for every healthcare professional. Open a course, study the lecture and the reading, then mark it as complete.</Txt>
          <View style={st.search}>
            <Icon name="search" size={18} color={C.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search courses" placeholderTextColor={C.faint} style={st.searchInput} accessibilityLabel="Search courses" autoCorrect={false} />
          </View>
          <Chips options={Object.keys(filters)} value={filter} onChange={(v: string) => setFilter(v || 'All')} />
          <View style={{ gap: 12, marginTop: 16 }}>
            {free.map((c) => {
              const s = stateOf(user, c.id);
              return (
                <Card key={c.id} onPress={() => router.push({ pathname: '/course/[id]', params: { id: c.id } })} accessibilityLabel={`${c.title}. ${stateLabel[s]}`}>
                  <Row align="flex-start" gap={14}>
                    <IconTile name={c.icon} />
                    <View style={{ flex: 1 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Pill label="Free" tone="sage" />
                        <Txt v="caption" color={s === 'done' ? C.emerald : s === 'started' ? C.goldInk : C.faint}>{s === 'done' ? '✓ ' : ''}{stateLabel[s]}</Txt>
                      </Row>
                      <Txt v="h3" style={{ marginTop: 8 }}>{c.title}</Txt>
                      <Txt v="small" numberOfLines={2}>{c.desc}</Txt>
                    </View>
                  </Row>
                </Card>
              );
            })}
            {!free.length ? <Txt v="small" style={{ textAlign: 'center', marginTop: 20 }}>No course matches your search.</Txt> : null}
          </View>
        </>
      ) : (
        <>
          <Txt v="small" style={{ marginTop: 14, marginBottom: 12 }}>In-depth courses: online recorded, or on request live online or in person, for individuals, groups, companies and hospitals.</Txt>
          <Notice tone="sage" icon="mail" text="No prices are shown and nothing is paid in the app. Send a request: the Speranza Health team confirms the price and dates with you by email." />
          <View style={{ gap: 12, marginTop: 16 }}>
            {content.advanced.map((c, i) => (
              <Card key={c.id} onPress={() => router.push({ pathname: '/advanced/[id]', params: { id: c.id } })} accessibilityLabel={c.title}>
                <Row align="flex-start" gap={14}>
                  <View style={st.num}><Txt v="h3" color={C.goldInk}>{String(i + 1).padStart(2, '0')}</Txt></View>
                  <View style={{ flex: 1 }}>
                    <Row gap={8}>
                      <Pill label="Advanced" tone="gold" />
                      <Txt v="caption">{c.includes.length ? `${c.includes.length} courses in one` : `${c.modules.length} modules`}</Txt>
                    </Row>
                    <Txt v="h3" style={{ marginTop: 8 }}>{c.title}</Txt>
                    <Txt v="small" numberOfLines={3}>{c.desc}</Txt>
                  </View>
                </Row>
              </Card>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderWidth: 1.2, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 12, marginVertical: 14, minHeight: 46 },
  searchInput: { flex: 1, fontFamily: F.regular, fontSize: 15.5, color: C.ink, paddingVertical: 10 },
  num: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' },
});
