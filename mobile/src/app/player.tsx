import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Txt } from '@/ui/kit';
import { VideoFrame } from '@/ui/VideoFrame';
import { C } from '@/ui/theme';

/** Full-screen player for a professionals' video (YouTube or an Instagram reel). */
export default function Player() {
  const { embed, title, platform } = useLocalSearchParams<{ embed: string; title: string; platform?: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: C.noir, padding: 16, justifyContent: 'center' }}>
      <Stack.Screen options={{ title: title || 'Video' }} />
      {embed ? <VideoFrame embed={embed} title={title || 'Video'} aspect={platform === 'instagram' ? 9 / 16 : 16 / 9} autoLoad /> : null}
      <Txt v="h3" color={C.white} style={{ marginTop: 14 }}>{title}</Txt>
    </View>
  );
}
