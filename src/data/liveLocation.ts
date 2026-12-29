// Live location: sharing where this phone is, and seeing who else is sharing.
//
//  • Off unless this person turns it on, on this phone, for a time they choose.
//  • While on, the phone shows it: Android keeps a notification up, iPhone shows
//    its own location indicator.
//  • Only the latest position is sent. The database (see the live_location
//    migration) keeps no history and hides it once the chosen time is up.
//  • In demo mode nothing is sent; the map shows sample positions.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { ensurePermission } from '../lib/alerts';
import { supabase } from '../lib/supabase';
import { DEMO_ME } from './sampleData';
import { useStore } from './store';

const TASK = 'kinly-live-location';
const SHARING_KEY = 'kinly-sharing';
const PENDING_STOP_KEY = 'kinly-sharing-pending-stop';
const native = Platform.OS !== 'web';

/** Send when the person has moved this far, or this long after the last send. */
const MIN_MOVE_METRES = 20;
const MAX_QUIET_MS = 5 * 60000;

export interface LivePosition {
  memberId: string;
  lat: number;
  lng: number;
  /** Metres. */
  accuracy: number | null;
  at: string; // ISO time
}

/** null `until` means "until I turn it off". */
export interface Sharing {
  until: string | null;
}

interface LiveState {
  sharing: Sharing | null;
  people: LivePosition[];
  /** Set when the latest positions couldn't be fetched. */
  offline: boolean;
}

export const useLive = create<LiveState>(() => ({ sharing: null, people: [], offline: false }));

const expired = (s: Sharing) => s.until !== null && new Date(s.until).getTime() <= Date.now();

async function readSharing(): Promise<Sharing | null> {
  const raw = await AsyncStorage.getItem(SHARING_KEY);
  return raw ? (JSON.parse(raw) as Sharing) : null;
}

async function setSharing(s: Sharing | null) {
  if (s) await AsyncStorage.setItem(SHARING_KEY, JSON.stringify(s));
  else await AsyncStorage.removeItem(SHARING_KEY);
  useLive.setState({ sharing: s });
}

// ── Sending this phone's position ─────────────────────────────────────────

let lastSent: { lat: number; lng: number; at: number } | null = null;

function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.sqrt(x * x + y * y) * 6371000;
}

async function sendPosition(loc: Location.LocationObject) {
  if (!supabase) return;
  const here = { lat: loc.coords.latitude, lng: loc.coords.longitude, at: Date.now() };
  if (lastSent && here.at - lastSent.at < MAX_QUIET_MS && metresBetween(lastSent, here) < MIN_MOVE_METRES) return;
  const { data, error } = await supabase.rpc('update_my_location', {
    new_lat: here.lat,
    new_lng: here.lng,
    new_accuracy: loc.coords.accuracy,
    at: new Date(loc.timestamp).toISOString(),
  });
  if (error) return; // No signal: the next position will do.
  if (data === false) await stopOnThisPhone(); // Stopped elsewhere, or run out.
  else lastSent = here;
}

if (native) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (error) return;
    const sharing = await readSharing();
    if (!sharing || expired(sharing)) {
      await stopOnThisPhone();
      return;
    }
    const latest = data?.locations?.[data.locations.length - 1];
    if (latest) await sendPosition(latest);
  });
}

async function startUpdates() {
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 20000,
    // Android uses the time above; iPhone only listens to distance.
    distanceInterval: Platform.OS === 'ios' ? MIN_MOVE_METRES : 0,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    activityType: Location.ActivityType.Other,
    foregroundService: {
      notificationTitle: 'Sharing your location',
      notificationBody: 'Your family can see where you are. Open Kinly to stop.',
      notificationColor: '#1F6F64',
      killServiceOnDestroy: false,
    },
  });
}

/** Switches location off on this phone, whatever the server says. */
async function stopOnThisPhone() {
  lastSent = null;
  await setSharing(null);
  if (native && (await Location.hasStartedLocationUpdatesAsync(TASK).catch(() => false))) {
    await Location.stopLocationUpdatesAsync(TASK).catch(() => {});
  }
}

/** Starts sharing for `minutes` (null = until turned off). Returns a problem to show, or null. */
export async function startSharing(minutes: number | null): Promise<string | null> {
  if (!native) return 'Sharing your location works in the phone app.';
  const live = useStore.getState().mode === 'live';
  try {
    // Sharing should never be invisible, so Android's notification is a must.
    if (live && Platform.OS === 'android' && !(await ensurePermission(true))) {
      return 'Turn on notifications for Kinly in your phone’s settings first, so your phone can always show when you’re sharing.';
    }
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return 'Kinly isn’t allowed to use your location. You can change that in your phone’s settings.';
    if (!(await Location.hasServicesEnabledAsync())) return 'Location is switched off on this phone. Turn it on and try again.';

    if (!live) {
      // Demo: show this phone on its own map only, and don't remember it.
      useLive.setState({ sharing: { until: minutes === null ? null : new Date(Date.now() + minutes * 60000).toISOString() } });
      return null;
    }

    // iPhone keeps going more reliably with "Always"; it still works without.
    if (Platform.OS === 'ios') await Location.requestBackgroundPermissionsAsync().catch(() => null);

    if (!supabase) return 'Not connected.';
    const { data, error } = await supabase.rpc('start_location_sharing', { for_minutes: minutes });
    if (error) return 'Couldn’t start sharing. Check your connection and try again.';
    await AsyncStorage.removeItem(PENDING_STOP_KEY);
    lastSent = null;
    await setSharing({ until: (data as string | null) ?? null });
    await startUpdates();
    return null;
  } catch {
    await stopSharing();
    return 'Couldn’t start sharing on this phone. Please try again.';
  }
}

/** Stops sharing straight away. If there's no signal, the family's copy is wiped as soon as there is. */
export async function stopSharing(): Promise<void> {
  await stopOnThisPhone();
  if (!supabase || useStore.getState().mode !== 'live') return;
  await AsyncStorage.setItem(PENDING_STOP_KEY, '1');
  await sendPendingStop();
}

async function sendPendingStop() {
  if (!supabase || !(await AsyncStorage.getItem(PENDING_STOP_KEY))) return;
  const { error } = await supabase.rpc('stop_location_sharing');
  if (!error) await AsyncStorage.removeItem(PENDING_STOP_KEY);
}

/** Before signing out: stop, and leave nothing behind for the next person on this phone. */
export async function stopSharingForSignOut(): Promise<void> {
  if (await readSharing()) await stopSharing();
  else await sendPendingStop();
  await clearLiveLocation();
}

export async function clearLiveLocation(): Promise<void> {
  await stopOnThisPhone();
  await AsyncStorage.removeItem(PENDING_STOP_KEY);
  useLive.setState({ people: [] });
}

/** Puts the phone back in line with what was chosen (after a restart, or when time runs out). */
async function checkSharing() {
  if (useStore.getState().mode !== 'live') {
    const demo = useLive.getState().sharing;
    if (demo && expired(demo)) useLive.setState({ sharing: null });
    return;
  }
  await sendPendingStop();
  const sharing = await readSharing();
  if (!sharing) {
    if (useLive.getState().sharing) useLive.setState({ sharing: null });
    return;
  }
  if (expired(sharing)) {
    await stopOnThisPhone();
    return;
  }
  useLive.setState({ sharing });
  if (!native || AppState.currentState !== 'active') return;
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) return;
  const { granted } = await Location.getForegroundPermissionsAsync();
  if (granted) await startUpdates();
  else await stopSharing();
}

/** Runs for the whole app while someone is signed in (or in the demo). */
export function useLiveLocationUpkeep(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const check = () => {
      checkSharing().catch(() => {});
    };
    check();
    const timer = setInterval(check, 30000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [active]);
}

// ── Seeing the family ─────────────────────────────────────────────────────

interface Row {
  member_id: string;
  sharing: boolean;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  recorded_at: string | null;
}

async function fetchPeople() {
  const { familyId } = useStore.getState();
  if (!supabase || !familyId) return;
  const { data, error } = await supabase
    .from('live_locations')
    .select('member_id, sharing, lat, lng, accuracy, recorded_at')
    .eq('family_id', familyId)
    .eq('sharing', true);
  if (error) {
    useLive.setState({ offline: true });
    return;
  }
  const people = (data as Row[]).flatMap((r) =>
    r.lat === null || r.lng === null || !r.recorded_at
      ? []
      : [{ memberId: r.member_id, lat: r.lat, lng: r.lng, accuracy: r.accuracy, at: r.recorded_at }],
  );
  useLive.setState({ people, offline: false });
}

const DEMO_CENTRE = { lat: 51.7527, lng: -0.3394 };

function samplePeople(centre: { lat: number; lng: number }): LivePosition[] {
  const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();
  return [
    { memberId: 'm-dad', lat: centre.lat + 0.0062, lng: centre.lng - 0.0098, accuracy: 15, at: ago(0) },
    { memberId: 'm-ella', lat: centre.lat - 0.0048, lng: centre.lng + 0.0071, accuracy: 25, at: ago(2) },
  ];
}

/** Keeps `people` fresh while the map is on screen. */
export function useFamilyPositions() {
  const mode = useStore((s) => s.mode);
  const familyId = useStore((s) => s.familyId);
  const sharing = useLive((s) => s.sharing !== null);

  useEffect(() => {
    if (mode !== 'live' || !supabase || !familyId) return;
    const client = supabase;
    fetchPeople();
    const channel = client
      .channel(`live-location:${familyId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_locations', filter: `family_id=eq.${familyId}` }, fetchPeople)
      .subscribe();
    // Catches sharing that has run out, and anything missed.
    const timer = setInterval(fetchPeople, 20000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && fetchPeople());
    return () => {
      clearInterval(timer);
      sub.remove();
      client.removeChannel(channel);
    };
  }, [mode, familyId]);

  useEffect(() => {
    if (mode !== 'demo') return;
    if (!sharing || !native) {
      useLive.setState({ people: samplePeople(DEMO_CENTRE) });
      return;
    }
    let watch: Location.LocationSubscription | null = null;
    let done = false;
    Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 5 }, (loc) => {
      const here = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      useLive.setState({
        people: [
          { memberId: DEMO_ME, ...here, accuracy: loc.coords.accuracy, at: new Date(loc.timestamp).toISOString() },
          ...samplePeople(here),
        ],
      });
    })
      .then((w) => {
        if (done) w.remove();
        else watch = w;
      })
      .catch(() => {});
    return () => {
      done = true;
      watch?.remove();
    };
  }, [mode, sharing]);
}
