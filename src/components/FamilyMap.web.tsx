// The map uses the phone's own map drawing, so the web preview shows a note.
import { View } from 'react-native';
import { usePalette } from '../theme/theme';
import type { FamilyMapProps } from './FamilyMap';
import { Ionicons, Txt } from './ui';

export type { FamilyMapRef } from './FamilyMap';

export function FamilyMap(_: FamilyMapProps) {
  const p = usePalette();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24, backgroundColor: p.segment }}>
      <Ionicons name="map-outline" size={34} color={p.sub} />
      <Txt variant="small" style={{ textAlign: 'center' }}>The map shows in the phone app.</Txt>
    </View>
  );
}
