import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Avatar, Card, Empty, Ionicons, PressRow, Rows, Screen, Section, Txt, styles } from '../../components/ui';
import { DemoBanner } from '../../components/DemoBanner';
import { useMemberMap, useMembers } from '../../data/hooks';
import { useStore } from '../../data/store';
import { addDays, eventStart, greeting, longDate, relativeDay, todayKey } from '../../lib/dates';
import { usePalette } from '../../theme/theme';

export default function Today() {
  const p = usePalette();
  const members = useMembers();
  const byId = useMemberMap();
  const meId = useStore((s) => s.meId);
  const events = useStore((s) => s.events);
  const items = useStore((s) => s.items);
  const lists = useStore((s) => s.lists);
  const jobs = useStore((s) => s.jobs);
  const checkins = useStore((s) => s.checkins);
  const me = byId[meId];

  const upcoming = useMemo(() => {
    const now = Date.now();
    const today = todayKey();
    return events
      .flatMap((e) => {
        // Show a weekly event on its next date.
        let date = e.date;
        if (e.repeatWeekly) while (date < today) date = addDays(date, 7);
        return [{ ...e, date }];
      })
      .filter((e) => eventStart(e.date, e.end || e.start).getTime() > now)
      .sort((a, b) => eventStart(a.date, a.start).getTime() - eventStart(b.date, b.start).getTime());
  }, [events]);

  const next = upcoming[0];
  const later = upcoming.slice(1, 4);

  const tagged = items.filter((i) => !i.done && i.tags.includes(meId) && i.addedBy !== meId);
  const toApprove = me?.role === 'parent' ? jobs.filter((j) => j.status === 'waiting') : [];
  const pickups = checkins.filter((c) => c.kind === 'pickup' && c.memberId !== meId && Date.now() - new Date(c.at).getTime() < 3 * 3600000);

  const minsToNext = next ? Math.round((eventStart(next.date, next.start).getTime() - Date.now()) / 60000) : 0;
  const nextLabel = !next ? '' : minsToNext <= 0 ? 'On now' : minsToNext < 90 ? `In ${minsToNext} min` : relativeDay(next.date);

  return (
    <Screen>
      <DemoBanner />
      <View style={[styles.between, { alignItems: 'flex-start' }]}>
        <View style={{ gap: 4, flex: 1 }}>
          <Txt variant="smallStrong" color={p.sub}>{longDate(todayKey())}</Txt>
          <Txt variant="title" accessibilityRole="header">{greeting()}</Txt>
        </View>
        <View style={{ flexDirection: 'row' }} accessibilityLabel="Family members">
          {members.slice(0, 5).map((m, i) => (
            <View key={m.id} style={{ marginLeft: i ? -10 : 0, borderWidth: 2, borderColor: p.bg, borderRadius: 20 }}>
              <Avatar member={m} size={34} />
            </View>
          ))}
        </View>
      </View>

      {next ? (
        <Card
          onPress={() => router.push(`/event/${next.id}`)}
          accessibilityLabel={`Next up: ${next.title}`}
          style={{ backgroundColor: p.accent, borderColor: p.accent, gap: 8, padding: 18 }}
        >
          <Txt variant="label" color="#FFFFFF">Next up · {nextLabel}</Txt>
          <Txt variant="heading" color="#FFFFFF">
            {next.memberId ? `${byId[next.memberId]?.name ?? ''} — ` : ''}{next.title}
          </Txt>
          <Txt color="#FFFFFF">{next.start}–{next.end}{next.place ? ` · ${next.place}` : ''}</Txt>
          {next.alertMemberIds.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="notifications-outline" size={16} color="#FFFFFF" />
              <Txt variant="smallStrong" color="#FFFFFF">
                Alerting {next.alertMemberIds.map((id) => byId[id]?.name).filter(Boolean).join(', ')}
              </Txt>
            </View>
          ) : null}
        </Card>
      ) : (
        <Card><Empty text="Nothing else planned. Add an event from the Calendar tab." /></Card>
      )}

      {tagged.length + toApprove.length + pickups.length > 0 ? (
        <Section title="Needs you">
          {pickups.map((c) => (
            <Card key={c.id} onPress={() => router.push('/checkin')} style={{ borderColor: p.danger, backgroundColor: p.dangerSoft, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar member={byId[c.memberId]} />
              <Txt variant="bodyStrong" color={p.danger} style={{ flex: 1 }}>
                {byId[c.memberId]?.name} asked to be picked up from {c.place}
              </Txt>
            </Card>
          ))}
          {tagged.slice(0, 3).map((i) => {
            const list = lists.find((l) => l.id === i.listId);
            return (
              <Card key={i.id} onPress={() => router.push(`/list/${i.listId}`)} style={{ flexDirection: 'row', gap: 12 }}>
                <Avatar member={byId[i.addedBy]} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="bodyStrong">
                    {byId[i.addedBy]?.name ?? 'Someone'} tagged you in <Txt variant="bodyStrong" color={p.accentText}>{list?.title || 'a list'}</Txt>
                  </Txt>
                  <Txt variant="small">{i.message ? `“${i.message}”` : i.name}</Txt>
                </View>
              </Card>
            );
          })}
          {toApprove.length ? (
            <Card onPress={() => router.push('/jobs')} accessibilityLabel={`${toApprove.length} job${toApprove.length === 1 ? '' : 's'} waiting for your check`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Ionicons name="checkmark-done-circle-outline" size={30} color={p.warn} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>
                {toApprove.length} job{toApprove.length === 1 ? '' : 's'} waiting for your check
              </Txt>
            </Card>
          ) : null}
        </Section>
      ) : null}

      <Section
        title="Coming up"
        action={<Txt variant="smallStrong" color={p.accentText} onPress={() => router.push('/calendar')}>See calendar</Txt>}
      >
        {later.length ? (
          <Rows>
            {later.map((e) => (
              <PressRow key={e.id} onPress={() => router.push(`/event/${e.id}`)} label={e.title}>
                <View style={{ width: 4, height: 34, borderRadius: 2, backgroundColor: e.memberId ? byId[e.memberId]?.color ?? p.sub : p.accent }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="bodyStrong">{e.memberId ? `${byId[e.memberId]?.name ?? ''} — ` : ''}{e.title}</Txt>
                  <Txt variant="small">{relativeDay(e.date)} · {e.start}{e.memberId ? '' : ' · everyone'}</Txt>
                </View>
              </PressRow>
            ))}
          </Rows>
        ) : (
          <Card><Empty text="Nothing else this week." /></Card>
        )}
      </Section>

      <Section title="Lists">
        <View style={styles.wrap}>
          {lists.slice(0, 4).map((l) => {
            const open = items.filter((i) => i.listId === l.id && !i.done);
            const forMe = open.filter((i) => i.tags.includes(meId)).length;
            return (
              <Card key={l.id} onPress={() => router.push(`/list/${l.id}`)} style={{ flexBasis: '47%', flexGrow: 1, gap: 4 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>{l.title || 'Untitled list'}</Txt>
                <Txt variant="small">{open.length} to get{forMe ? ` · ${forMe} for you` : ''}</Txt>
              </Card>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}
