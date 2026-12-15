import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { Button, Card, Ionicons, Rows, Screen, Section, ToggleRow, TopBar, Txt, styles } from '../components/ui';
import { useMe, useMemberMap } from '../data/hooks';
import { useStore } from '../data/store';
import { syncNow } from '../data/sync';
import type { NotifyFeature } from '../data/types';
import { timeAgo } from '../lib/dates';
import { nowIso } from '../lib/id';
import { usePalette } from '../theme/theme';

const FEATURES: { key: NotifyFeature; name: string; sub: string }[] = [
  { key: 'calendar', name: 'Calendar', sub: 'Event reminders and new events' },
  { key: 'lists', name: 'Lists', sub: 'When someone tags you' },
  { key: 'meals', name: 'Meal planner', sub: 'When the week’s plan changes' },
  { key: 'jobs', name: 'Jobs', sub: 'Jobs to check and approvals' },
  { key: 'checkins', name: 'Check-ins', sub: 'Arrivals and pick-up requests' },
];

export default function SyncScreen() {
  const p = usePalette();
  const mode = useStore((s) => s.mode);
  const sync = useStore((s) => s.sync);
  const outbox = useStore((s) => s.outbox.length);
  const devices = useStore((s) => s.devices);
  const deviceId = useStore((s) => s.deviceId);
  const notify = useStore((s) => s.settings.notify);
  const { updateSettings, put, remove } = useStore.getState();
  const me = useMe();
  const byId = useMemberMap();
  const [busy, setBusy] = useState(false);

  const setFeature = (key: NotifyFeature, on: boolean) => {
    const next = { ...notify, [key]: on };
    updateSettings({ notify: next });
    // Tell the server which push alerts this phone wants.
    const d = devices.find((x) => x.id === deviceId);
    if (d) {
      const muted = (Object.keys(next) as NotifyFeature[]).filter((k) => !next[k]);
      put('devices', { ...d, muted, updatedAt: nowIso() });
    }
  };

  const doSync = async () => {
    setBusy(true);
    await syncNow();
    setBusy(false);
  };

  const removeDevice = (id: string, name: string) => {
    const go = () => remove('devices', id);
    const msg = `${name} will stop getting family alerts. Sign out on that phone too, or change its password, if it was lost.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg)) go();
    } else {
      Alert.alert('Remove this device?', msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: go }]);
    }
  };

  const title =
    mode === 'demo' ? 'Demo mode'
      : busy || sync.state === 'syncing' ? 'Syncing…'
        : sync.state === 'offline' ? 'Offline – changes saved' : 'All up to date';
  const sub =
    mode === 'demo' ? 'Data is on this phone only until Supabase is connected.'
      : sync.state === 'offline' ? `${outbox} change${outbox === 1 ? '' : 's'} will send when you’re back online.`
        : sync.lastSyncedAt ? `Last synced ${timeAgo(sync.lastSyncedAt)} · works offline too` : 'Connecting…';

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar backLabel="More" />
      <Txt variant="heading" accessibilityRole="header">{"Sync & devices"}</Txt>

      <Card style={{ backgroundColor: p.accent, borderColor: p.accent, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={sync.state === 'offline' ? 'cloud-offline-outline' : 'sync-outline'} size={28} color="#FFFFFF" />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="section" color="#FFFFFF">{title}</Txt>
          <Txt variant="small" color="#FFFFFF">{sub}</Txt>
        </View>
        {mode === 'live' ? (
          <Pressable
            onPress={doSync}
            disabled={busy}
            accessibilityRole="button"
            style={{ backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' }}
          >
            <Txt variant="smallStrong" color={p.accent}>Sync now</Txt>
          </Pressable>
        ) : null}
      </Card>
      {mode === 'live' && sync.state !== 'offline' && sync.message ? <Txt variant="small" color={p.warn}>{sync.message}</Txt> : null}

      <Section title="Notify me about">
        <Txt variant="small">Everything still syncs; this only changes the alerts on this phone.</Txt>
        <Rows>
          {FEATURES.map((f) => (
            <ToggleRow key={f.key} title={f.name} subtitle={f.sub} value={notify[f.key]} onChange={(on) => setFeature(f.key, on)} />
          ))}
        </Rows>
      </Section>

      <Section title="Signed-in devices">
        {devices.length === 0 ? <Txt variant="small">No devices yet.</Txt> : null}
        <Rows>
          {devices.map((d) => {
            const owner = byId[d.memberId];
            const canRemove = me?.role === 'parent' || d.memberId === me?.id;
            return (
              <View key={d.id} style={styles.row}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: owner?.color ?? p.sub }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="bodyStrong">{d.name}{owner ? ` (${owner.name})` : ''}</Txt>
                  <Txt variant="small">
                    {d.id === deviceId ? 'This phone' : `Active ${timeAgo(d.lastSeen)}`}
                    {d.pushToken ? ' · push on' : ''}
                  </Txt>
                </View>
                {canRemove && d.id !== deviceId ? (
                  <Button label="Remove" kind="danger" onPress={() => removeDevice(d.id, d.name)} style={{ minHeight: 34, borderRadius: 17, paddingHorizontal: 10 }} />
                ) : null}
              </View>
            );
          })}
        </Rows>
      </Section>
      {mode === 'demo' ? (
        <Button label="Reset demo data" kind="quiet" onPress={() => useStore.getState().enterDemo()} />
      ) : null}
    </Screen>
  );
}
