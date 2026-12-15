import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Chip, Empty, FloatingButton, Ionicons, Screen, Txt, styles } from '../../components/ui';
import { useMemberMap, useMembers } from '../../data/hooks';
import { useStore } from '../../data/store';
import { occursOn } from '../../lib/events';
import { addDays, dayNumber, dayShort, leadLabel, longDate, monthName, todayKey, weekDays } from '../../lib/dates';
import { usePalette } from '../../theme/theme';

export default function Calendar() {
  const p = usePalette();
  const events = useStore((s) => s.events);
  const members = useMembers();
  const byId = useMemberMap();
  const [day, setDay] = useState(todayKey());
  const [who, setWho] = useState<string>('all');
  const days = weekDays(day);

  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => occursOn(e, day))
        .filter((e) => who === 'all' || e.memberId === who || e.memberId === null || e.alertMemberIds.includes(who))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [events, day, who],
  );
  const busy = useMemo(() => new Set(days.filter((d) => events.some((e) => occursOn(e, d)))), [days, events]);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={styles.between}>
          <Txt variant="title" accessibilityRole="header">{monthName(days[0])}</Txt>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Pressable accessibilityLabel="Previous week" hitSlop={8} onPress={() => setDay(addDays(day, -7))} style={{ padding: 8 }}>
              <Ionicons name="chevron-back" size={22} color={p.ink} />
            </Pressable>
            <Pressable accessibilityLabel="This week" onPress={() => setDay(todayKey())} style={{ padding: 8 }}>
              <Txt variant="smallStrong" color={p.accentText}>Today</Txt>
            </Pressable>
            <Pressable accessibilityLabel="Next week" hitSlop={8} onPress={() => setDay(addDays(day, 7))} style={{ padding: 8 }}>
              <Ionicons name="chevron-forward" size={22} color={p.ink} />
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 4 }}>
          {days.map((d) => {
            const sel = d === day;
            return (
              <Pressable
                key={d}
                onPress={() => setDay(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={longDate(d)}
                style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 14, backgroundColor: sel ? p.accent : p.surface }}
              >
                <Text style={{ fontSize: 11 * p.scale, fontWeight: '600', color: sel ? '#FFFFFF' : p.sub }}>{dayShort(d)}</Text>
                <Text style={{ fontSize: 17 * p.scale, fontWeight: '700', color: sel ? '#FFFFFF' : p.ink }}>{dayNumber(d)}</Text>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: busy.has(d) ? (sel ? '#FFFFFF' : p.accentText) : 'transparent' }} />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.wrap}>
          <Chip label="Everyone" selected={who === 'all'} onPress={() => setWho('all')} />
          {members.map((m) => (
            <Chip key={m.id} label={m.name} selected={who === m.id} onPress={() => setWho(m.id)} color={m.color} tint={m.tint} />
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <Txt variant="section" accessibilityRole="header">{day === todayKey() ? 'Today · ' : ''}{longDate(day)}</Txt>
          {dayEvents.length === 0 ? <Empty text="Nothing planned." /> : null}
          {dayEvents.map((e) => (
            <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityLabel={e.title} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 52, gap: 2 }}>
                <Txt variant="bodyStrong">{e.start}</Txt>
                <Txt variant="small">{e.end}</Txt>
              </View>
              <View style={{ width: 4, borderRadius: 2, backgroundColor: e.memberId ? byId[e.memberId]?.color ?? p.sub : p.accent }} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="bodyStrong">{e.memberId ? `${byId[e.memberId]?.name ?? ''} — ` : ''}{e.title}</Txt>
                {e.place ? <Txt variant="small">{e.place}</Txt> : null}
                {e.alertMemberIds.length ? (
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <Ionicons name="notifications-outline" size={14} color={p.sub} />
                    <Txt variant="small">
                      {e.alertMemberIds.map((id) => byId[id]?.name).filter(Boolean).join(', ')} · {e.leadMinutes ? `${leadLabel(e.leadMinutes)} before` : 'at start'}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </Card>
          ))}
        </View>
        <View style={{ height: 70 }} />
      </Screen>
      <FloatingButton label="Add event" onPress={() => router.push({ pathname: '/event/[id]', params: { id: 'new', date: day } })} />
    </View>
  );
}
