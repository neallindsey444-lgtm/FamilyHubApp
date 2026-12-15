// Event alerts and push notifications.
//
// Event reminders are scheduled ON EACH PHONE from the synced calendar: when
// an event says "alert Me and Dad 30 min before", Dad's phone schedules its
// own reminder as soon as the event syncs to it. That works offline, and it
// works in Expo Go.
//
// Messages that must reach someone straight away (a tag on a list item, a
// pick-up request, a job to approve) go through the `notify` Supabase
// function as push notifications. Push needs a development or store build of
// the app; Expo Go on Android can't receive them.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { eventStart, isValidDateKey, isValidTime, leadLabel, addDays, todayKey } from './dates';
import type { FamilyEvent } from '../data/types';

const ALERT_TAG = 'event-alert';
const HORIZON_DAYS = 28;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Family Hub',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** The next time each alert should fire, within the next four weeks. */
function upcomingStarts(e: FamilyEvent): Date[] {
  if (!isValidDateKey(e.date) || !isValidTime(e.start)) return [];
  const now = Date.now();
  const until = now + HORIZON_DAYS * 86400000;
  const starts: Date[] = [];
  if (!e.repeatWeekly) {
    starts.push(eventStart(e.date, e.start));
  } else {
    // Weekly events: every week from the first date that's still to come.
    let key = e.date;
    const today = todayKey();
    while (key < today) key = addDays(key, 7);
    for (let i = 0; i < 5; i++) starts.push(eventStart(addDays(key, i * 7), e.start));
  }
  return starts.filter((d) => d.getTime() <= until && d.getTime() > now);
}

/** Replaces this phone's scheduled event reminders with ones for `events`. */
export async function rescheduleEventAlerts(events: FamilyEvent[], meId: string, enabled: boolean) {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.tag === ALERT_TAG)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (!enabled || !(await ensurePermission(false))) return;

  const now = Date.now();
  const mine = events.filter((e) => e.alertMemberIds.includes(meId));
  // Phones limit how many reminders can wait at once (iOS: 64), so keep the soonest.
  const pending: { at: Date; e: FamilyEvent }[] = [];
  for (const e of mine) {
    for (const start of upcomingStarts(e)) {
      const at = new Date(start.getTime() - e.leadMinutes * 60000);
      if (at.getTime() > now + 5000) pending.push({ at, e });
    }
  }
  pending.sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const { at, e } of pending.slice(0, 50)) {
    const when = e.leadMinutes === 0 ? 'Starting now' : `In ${leadLabel(e.leadMinutes)}`;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: e.title,
        body: `${when} · ${e.start}${e.place ? ` · ${e.place}` : ''}`,
        data: { tag: ALERT_TAG, eventId: e.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'default' },
    });
  }
}

/** This phone's Expo push token, or null where push isn't available. */
export async function getPushToken(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  if (!(await ensurePermission(true))) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return null; // Set up EAS (see README) to turn on push.
  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch {
    return null;
  }
}

export function deviceLabel(): string {
  return Device.deviceName ?? Device.modelName ?? (Platform.OS === 'ios' ? 'iPhone' : 'Phone');
}
