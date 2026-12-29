// Background work that runs while the app is open: syncing with the family,
// registering this phone for push, and keeping event reminders up to date.
import { useEffect } from 'react';
import { deviceLabel, getPushToken, rescheduleEventAlerts } from '../lib/alerts';
import { newId, nowIso } from '../lib/id';
import { useLiveLocationUpkeep } from './liveLocation';
import { useSession } from './session';
import { useStore } from './store';
import { startSync } from './sync';

export function useAppEffects() {
  const status = useSession((s) => s.status);
  const familyId = useStore((s) => s.familyId);
  const events = useStore((s) => s.events);
  const meId = useStore((s) => s.meId);
  const calendarAlerts = useStore((s) => s.settings.notify.calendar);

  useLiveLocationUpkeep(status === 'ready' || status === 'demo');

  // Sync while signed in to a family.
  useEffect(() => {
    if (status !== 'ready') return;
    return startSync();
  }, [status, familyId]);

  // Make sure this phone is listed under Sync & devices, with its push token.
  useEffect(() => {
    if (status !== 'ready') return;
    let cancelled = false;
    (async () => {
      const token = await getPushToken();
      if (cancelled) return;
      const s = useStore.getState();
      const existing = s.devices.find((d) => d.id === s.deviceId);
      const muted = (Object.keys(s.settings.notify) as (keyof typeof s.settings.notify)[]).filter((k) => !s.settings.notify[k]);
      const id = existing?.id ?? newId();
      s.put('devices', {
        id,
        memberId: s.meId,
        name: existing?.name ?? deviceLabel(),
        pushToken: token ?? existing?.pushToken ?? null,
        muted,
        lastSeen: nowIso(),
        updatedAt: nowIso(),
      });
      if (!existing) s.setDeviceId(id);
    })();
    return () => {
      cancelled = true;
    };
  }, [status, familyId]);

  // Re-plan this phone's event reminders whenever the calendar changes.
  useEffect(() => {
    if (status === 'loading') return;
    const t = setTimeout(() => {
      rescheduleEventAlerts(events, meId, calendarAlerts).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [events, meId, calendarAlerts, status]);
}
