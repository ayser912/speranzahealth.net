import { View } from 'react-native';
import * as Linking from 'expo-linking';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { shortDate } from '@/lib/progress';
import { Button, Card, Screen, Txt } from '@/ui/kit';
import { C } from '@/ui/theme';

/** Account details (read only; changes are made by the team on request, as on the website). */
export default function Profile() {
  const { user } = useAuth();
  const { content } = useContent();
  const country = content.countries.find((c) => c.code === user?.country)?.name ?? user?.country;
  const rows: [string, string | undefined][] = [
    ['Full name', user?.name], ['Username', user?.username], ['Email', user?.email],
    ['Profession', content.professions[user?.profession ?? ''] ?? user?.profession], ['Country', country],
    ['Member since', shortDate(user?.createdAt)],
  ];
  return (
    <Screen>
      <Card>
        {rows.map(([k, v], i) => (
          <View key={k} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Txt v="caption">{k}</Txt>
            <Txt selectable>{v || '—'}</Txt>
          </View>
        ))}
      </Card>
      <Txt v="small" style={{ marginTop: 14, marginBottom: 12 }}>Need to change something? Email the Speranza team and we will update it for you.</Txt>
      <Button title="Email support" kind="secondary" icon="mail"
        onPress={() => Linking.openURL(`mailto:${content.platform.support}?subject=${encodeURIComponent('Change my account details')}&body=${encodeURIComponent(`Username: ${user?.username ?? ''}\n\nPlease change:\n`)}`)} />
    </Screen>
  );
}
