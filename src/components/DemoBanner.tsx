import { View } from 'react-native';
import { useStore } from '../data/store';
import { usePalette } from '../theme/theme';
import { Ionicons, Txt } from './ui';

/** Shown while the app isn't connected to Supabase yet. */
export function DemoBanner() {
  const p = usePalette();
  const mode = useStore((s) => s.mode);
  if (mode !== 'demo') return null;
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: p.segment }}>
      <Ionicons name="information-circle-outline" size={20} color={p.sub} />
      <Txt variant="small" color={p.ink} style={{ flex: 1 }}>
        Demo mode: sample family, saved on this phone only. Connect Supabase to sync with your family.
      </Txt>
    </View>
  );
}
