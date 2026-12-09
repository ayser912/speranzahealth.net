import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Txt } from './kit';
import { C } from './theme';

/** Completed free courses as a ring (Overview, as on the website portal). */
export function ProgressRing({ done, total, size = 92, dark = false }: { done: number; total: number; size?: number; dark?: boolean }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessible accessibilityLabel={`${done} of ${total} free courses completed`}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={dark ? 'rgba(255,255,255,0.12)' : C.sage} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={dark ? C.mint : C.vivid} strokeWidth={stroke} fill="none"
          strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - pct)} strokeLinecap="round" />
      </Svg>
      <Txt v="h2" color={dark ? C.white : C.noir}>{Math.round(pct * 100)}%</Txt>
    </View>
  );
}
