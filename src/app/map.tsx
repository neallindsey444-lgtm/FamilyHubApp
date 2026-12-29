import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FamilyMap, type FamilyMapRef } from '../components/FamilyMap';
import { Avatar, Button, Card, Chip, Empty, PressRow, Rows, TopBar, Txt, styles } from '../components/ui';
import { useMemberMap } from '../data/hooks';
import { startSharing, stopSharing, useFamilyPositions, useLive, type LivePosition } from '../data/liveLocation';
import { useStore } from '../data/store';
import { clockTime, timeAgo } from '../lib/dates';
import { usePalette } from '../theme/theme';

const DURATIONS: { label: string; minutes: number | null }[] = [
  { label: '1 hour', minutes: 60 },
  { label: '8 hours', minutes: 480 },
  { label: 'Until I turn it off', minutes: null },
];

const OLD_MS = 15 * 60000;
const isOld = (p: LivePosition) => Date.now() - new Date(p.at).getTime() > OLD_MS;

export default function LiveMap() {
  const p = usePalette();
  const byId = useMemberMap();
  const meId = useStore((s) => s.meId);
  const demo = useStore((s) => s.mode === 'demo');
  const { sharing, people, offline } = useLive();
  const map = useRef<FamilyMapRef>(null);
  const [minutes, setMinutes] = useState<number | null>(60);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [, tick] = useState(0);
  useFamilyPositions();

  // Keep "2 min ago" up to date.
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const run = async (action: () => Promise<string | null | void>) => {
    if (busy) return;
    setBusy(true);
    setProblem((await action()) ?? null);
    setBusy(false);
  };

  const sorted = [...people].sort((a, b) => (a.memberId === meId ? -1 : b.memberId === meId ? 1 : 0));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10, gap: 4 }}>
        <TopBar backLabel="More" right={people.length ? <Button label="Show all" kind="quiet" icon="scan-outline" onPress={() => map.current?.showAll()} /> : null} />
        <Txt variant="heading" accessibilityRole="header">Live map</Txt>
        {demo ? <Txt variant="small">Demo: the other people are samples, and your position stays on this phone.</Txt> : null}
        {offline ? <Txt variant="small" color={p.warn}>No connection. Showing the last positions received.</Txt> : null}
      </View>

      <View style={{ flex: 1, minHeight: 200, borderTopWidth: 1, borderBottomWidth: 1, borderColor: p.line }}>
        {people.length ? (
          // A new key in the demo re-centres the map when it jumps to this phone.
          <FamilyMap key={demo ? String(people.length) : 'live'} ref={map} people={people} members={byId} isOld={isOld} />
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
            <Empty text={sharing ? 'Finding your position…' : 'Nobody is sharing their location right now.'} />
          </View>
        )}
      </View>

      <ScrollView style={{ flexGrow: 0, maxHeight: '48%' }} contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card style={{ gap: 12 }}>
          {sharing ? (
            <>
              <Txt variant="section">
                {demo ? 'Showing you on this map' : 'You’re sharing your location'}
                {sharing.until ? ` until ${clockTime(sharing.until)}` : ''}
              </Txt>
              {demo ? null : <Txt variant="small">Your family can see where you are, even when Kinly is closed.</Txt>}
              <Button label="Stop sharing" kind="danger" icon="stop-circle-outline" disabled={busy} onPress={() => run(stopSharing)} />
            </>
          ) : (
            <>
              <Txt variant="section">Share where I am</Txt>
              <View style={styles.wrap}>
                {DURATIONS.map((d) => (
                  <Chip key={d.label} label={d.label} selected={minutes === d.minutes} onPress={() => setMinutes(d.minutes)} />
                ))}
              </View>
              <Txt variant="small">
                Kinly sends your location to your family while sharing is on, even when the app is closed. Your phone shows when it’s on, no history is kept, and only you can start or stop it.
              </Txt>
              <Button label="Start sharing" icon="navigate-outline" disabled={busy} onPress={() => run(() => startSharing(minutes))} />
            </>
          )}
          {busy ? <ActivityIndicator color={p.accent} /> : null}
          {problem ? <Txt variant="smallStrong" color={p.danger} accessibilityLiveRegion="polite">{problem}</Txt> : null}
        </Card>

        {sorted.length ? (
          <Rows>
            {sorted.map((x) => {
              const name = x.memberId === meId ? 'You' : byId[x.memberId]?.name ?? 'Someone';
              return (
                <PressRow key={x.memberId} label={`Show ${name} on the map`} onPress={() => map.current?.showPerson(x.memberId)}>
                  <Avatar member={byId[x.memberId]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="bodyStrong">{name}</Txt>
                    <Txt variant="small" color={isOld(x) ? p.warn : undefined}>
                      {isOld(x) ? 'Last seen' : 'Updated'} {timeAgo(x.at)}
                      {x.accuracy ? ` · within about ${Math.max(5, Math.round(x.accuracy / 5) * 5)} m` : ''}
                    </Txt>
                  </View>
                </PressRow>
              );
            })}
          </Rows>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
