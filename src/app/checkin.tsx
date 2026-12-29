import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Avatar, Button, Card, Chip, Empty, Field, Rows, Screen, Section, TopBar, Txt, styles } from '../components/ui';
import { useMemberMap } from '../data/hooks';
import { useStore } from '../data/store';
import type { CheckIn } from '../data/types';
import { clockTime, relativeDay, toKey } from '../lib/dates';
import { usePalette } from '../theme/theme';

const PLACES = ['Home', 'School', 'Leisure centre', 'Work'];

function describe(c: CheckIn): string {
  if (c.kind === 'pickup') return `Asked for a pick-up from ${c.place}`;
  if (c.kind === 'onway') return `On the way to ${c.place}`;
  return `Arrived at ${c.place}`;
}

export default function CheckInScreen() {
  const p = usePalette();
  const checkins = useStore((s) => s.checkins);
  const meId = useStore((s) => s.meId);
  const checkIn = useStore((s) => s.checkIn);
  const byId = useMemberMap();
  const [place, setPlace] = useState('Home');
  const [other, setOther] = useState('');
  const [sent, setSent] = useState<string | null>(null);

  const where = place === 'Other' ? other.trim() : place;
  const feed = useMemo(() => [...checkins].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12), [checkins]);

  const send = (kind: CheckIn['kind']) => {
    if (!where) return;
    checkIn(kind, where);
    setSent(kind === 'pickup' ? 'Pick-up request sent to the family.' : 'Sent to the family.');
    setTimeout(() => setSent(null), 3000);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar backLabel="More" />
      <View style={{ gap: 4 }}>
        <Txt variant="heading" accessibilityRole="header">Check-in</Txt>
        <Txt variant="small">Let the family know where you are. Nothing is shared until you tap. To show where you are on a map, use Live map instead.</Txt>
      </View>

      <Card style={{ gap: 12 }}>
        <Txt variant="section">Check in now</Txt>
        <View style={styles.wrap}>
          {[...PLACES, 'Other'].map((pl) => (
            <Chip key={pl} label={pl} selected={place === pl} onPress={() => setPlace(pl)} />
          ))}
        </View>
        {place === 'Other' ? <Field label="Where?" value={other} onChangeText={setOther} placeholder="e.g. Sophie’s house" /> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="I've arrived" onPress={() => send('arrived')} disabled={!where} style={{ flex: 1 }} />
          <Button label="On my way" kind="outline" onPress={() => send('onway')} disabled={!where} style={{ flex: 1 }} />
        </View>
        <Button label="Please pick me up" kind="danger" icon="car-outline" onPress={() => send('pickup')} disabled={!where} />
        {sent ? <Txt variant="smallStrong" color={p.accentText} accessibilityLiveRegion="polite">{sent}</Txt> : null}
      </Card>

      <Section title="Latest">
        {feed.length === 0 ? (
          <Empty text="No check-ins yet." />
        ) : (
          <Rows>
            {feed.map((c) => (
              <View key={c.id} style={styles.row}>
                <Avatar member={byId[c.memberId]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="bodyStrong" color={c.kind === 'pickup' ? p.danger : p.ink}>
                    {c.memberId === meId ? 'You' : byId[c.memberId]?.name ?? 'Someone'}: {describe(c)}
                  </Txt>
                  <Txt variant="small">{relativeDay(toKey(new Date(c.at)))} · {clockTime(c.at)}</Txt>
                </View>
              </View>
            ))}
          </Rows>
        )}
      </Section>
    </Screen>
  );
}
