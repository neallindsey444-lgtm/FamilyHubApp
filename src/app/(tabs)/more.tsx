import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { Card, Ionicons, Screen, Txt, type IconName } from '../../components/ui';
import { useMemberMap } from '../../data/hooks';
import { useLive } from '../../data/liveLocation';
import { useStore } from '../../data/store';
import { clockTime, timeAgo, todayKey } from '../../lib/dates';
import { usePalette } from '../../theme/theme';

const KIND_TEXT = { arrived: 'arrived at', onway: 'on the way to', pickup: 'asked for a pick-up from' } as const;

export default function More() {
  const p = usePalette();
  const byId = useMemberMap();
  const meals = useStore((s) => s.meals);
  const jobs = useStore((s) => s.jobs);
  const checkins = useStore((s) => s.checkins);
  const devices = useStore((s) => s.devices);
  const sync = useStore((s) => s.sync);
  const mode = useStore((s) => s.mode);
  const meId = useStore((s) => s.meId);
  const sharing = useLive((s) => s.sharing);

  const tonight = meals.find((m) => m.date === todayKey());
  const waiting = jobs.filter((j) => j.status === 'waiting').length;
  const mine = jobs.filter((j) => j.memberId === meId && j.status === 'todo').length;
  const lastCheckIn = [...checkins].sort((a, b) => b.at.localeCompare(a.at))[0];

  const tiles: { href: Href; icon: IconName; color: string; tint: string; title: string; sub: string }[] = [
    {
      href: '/meals', icon: 'restaurant-outline', color: '#9A5B00', tint: '#FDF0DC', title: 'Meal planner',
      sub: tonight ? `Tonight: ${tonight.title} · ${byId[tonight.cookId]?.name ?? ''} cooking` : 'Plan this week’s dinners',
    },
    {
      href: '/jobs', icon: 'checkbox-outline', color: '#1F55B0', tint: '#E3F0FB', title: 'Jobs to do',
      sub: [mine ? `${mine} for you` : '', waiting ? `${waiting} waiting for a check` : ''].filter(Boolean).join(' · ') || 'All done',
    },
    {
      href: '/checkin', icon: 'location-outline', color: '#0B6B47', tint: '#DDF5EA', title: 'Check-in',
      sub: lastCheckIn
        ? `${byId[lastCheckIn.memberId]?.name ?? 'Someone'} ${KIND_TEXT[lastCheckIn.kind]} ${lastCheckIn.place} · ${clockTime(lastCheckIn.at)}`
        : 'Let the family know where you are',
    },
    {
      href: '/map', icon: 'map-outline', color: '#B0306A', tint: '#FBE3EE', title: 'Live map',
      sub: sharing ? `You’re sharing your location${sharing.until ? ` until ${clockTime(sharing.until)}` : ''}` : 'See who’s sharing where they are',
    },
    {
      href: '/sync', icon: 'sync-outline', color: '#5B32C9', tint: '#EDE7FE', title: 'Sync & devices',
      sub: mode === 'demo' ? 'Demo mode · not syncing yet' : `${sync.state === 'offline' ? 'Offline' : sync.lastSyncedAt ? `Synced ${timeAgo(sync.lastSyncedAt)}` : 'Syncing'} · ${devices.length} devices`,
    },
    { href: '/family', icon: 'people-outline', color: '#B4421F', tint: '#FDE6DE', title: 'Family & theme', sub: 'Members, invites, colours' },
  ];

  return (
    <Screen>
      <Txt variant="title" accessibilityRole="header">More</Txt>
      {tiles.map((t) => (
        <Card key={t.title} onPress={() => router.push(t.href)} accessibilityLabel={t.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: t.tint, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={t.icon} size={22} color={t.color} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="section">{t.title}</Txt>
            <Txt variant="small" numberOfLines={2}>{t.sub}</Txt>
          </View>
          <Ionicons name="chevron-forward" size={18} color={p.sub} />
        </Card>
      ))}
    </Screen>
  );
}
