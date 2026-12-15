import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Button, Card, Chip, Empty, Field, Ionicons, MemberTag, Screen, Segmented, TopBar, Txt, styles,
} from '../components/ui';
import { useMe, useMemberMap, useMembers } from '../data/hooks';
import { useStore, weeklyPoints } from '../data/store';
import type { Job } from '../data/types';
import { addDays, relativeDay, todayKey, weekDays } from '../lib/dates';
import { newId } from '../lib/id';
import { usePalette } from '../theme/theme';

const WEEKLY_GOAL = 100;
const REPEATS: { value: Job['repeat']; label: string }[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
];

export default function Jobs() {
  const p = usePalette();
  const jobs = useStore((s) => s.jobs);
  const meId = useStore((s) => s.meId);
  const { tickJob, approveJob, saveJob, remove } = useStore.getState();
  const me = useMe();
  const members = useMembers();
  const byId = useMemberMap();
  const isParent = me?.role === 'parent';

  const [tab, setTab] = useState<'everyone' | 'mine'>('everyone');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [who, setWho] = useState(members.find((m) => m.role === 'member')?.id ?? meId);
  const [dueIn, setDueIn] = useState(0);
  const [repeat, setRepeat] = useState<Job['repeat']>('once');
  const [points, setPoints] = useState('10');

  const week = weekDays(todayKey());
  const kids = members.filter((m) => m.role === 'member');

  const shown = useMemo(() => {
    const order = { waiting: 0, todo: 1, done: 2 } as const;
    return jobs
      .filter((j) => tab === 'everyone' || j.memberId === meId)
      // Hide finished jobs from previous weeks.
      .filter((j) => j.status !== 'done' || j.due >= week[0])
      .sort((a, b) => order[a.status] - order[b.status] || a.due.localeCompare(b.due));
  }, [jobs, tab, meId, week]);

  const add = () => {
    if (!title.trim()) return;
    saveJob({
      id: newId(), title: title.trim(), memberId: who, due: addDays(todayKey(), dueIn),
      repeat, points: Math.max(0, parseInt(points, 10) || 0), status: 'todo',
    });
    setTitle('');
    setAdding(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar backLabel="More" right={<Txt variant="smallStrong" color={p.sub}>{isParent ? 'Viewing as a parent' : ''}</Txt>} />
      <View style={styles.between}>
        <Txt variant="heading" accessibilityRole="header">Jobs to do</Txt>
        {isParent && !adding ? <Button label="New job" icon="add" onPress={() => setAdding(true)} style={{ minHeight: 40, borderRadius: 20 }} /> : null}
      </View>

      {kids.length ? (
        <View style={styles.wrap}>
          {kids.map((k) => {
            const pts = weeklyPoints(jobs, k.id, week);
            return (
              <Card key={k.id} style={{ flexBasis: '46%', flexGrow: 1, gap: 8, padding: 12 }}>
                <View style={styles.between}>
                  <Txt variant="smallStrong" color={k.color}>{k.name}</Txt>
                  <Txt variant="smallStrong">{pts} pts</Txt>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: p.segment, overflow: 'hidden' }}>
                  <View style={{ height: 6, width: `${Math.min(100, (pts / WEEKLY_GOAL) * 100)}%`, backgroundColor: k.color }} />
                </View>
                <Txt variant="small">Goal {WEEKLY_GOAL} this week</Txt>
              </Card>
            );
          })}
        </View>
      ) : null}

      {adding ? (
        <Card style={{ gap: 12 }}>
          <Field label="Job" value={title} onChangeText={setTitle} placeholder="e.g. Empty the dishwasher" />
          <Txt variant="smallStrong" color={p.sub}>For</Txt>
          <View style={styles.wrap}>
            {members.map((m) => (
              <Chip key={m.id} label={m.name} selected={who === m.id} onPress={() => setWho(m.id)} color={m.color} tint={m.tint} />
            ))}
          </View>
          <Txt variant="smallStrong" color={p.sub}>Due</Txt>
          <View style={styles.wrap}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} label={relativeDay(addDays(todayKey(), n))} selected={dueIn === n} onPress={() => setDueIn(n)} />
            ))}
          </View>
          <Segmented options={REPEATS} value={repeat} onChange={setRepeat} />
          <Field label="Points (0 for none)" value={points} onChangeText={setPoints} keyboardType="number-pad" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Cancel" kind="outline" onPress={() => setAdding(false)} style={{ flex: 1 }} />
            <Button label="Add job" onPress={add} disabled={!title.trim()} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : null}

      <Segmented
        options={[{ value: 'everyone', label: 'Everyone' }, { value: 'mine', label: 'Mine' }]}
        value={tab}
        onChange={setTab}
      />

      {shown.length === 0 ? <Empty text={tab === 'mine' ? 'No jobs for you. Nice!' : 'No jobs yet.'} /> : null}
      {shown.map((j) => {
        const done = j.status === 'done';
        const waiting = j.status === 'waiting';
        const ring = done ? p.accent : waiting ? '#C98A1E' : p.dark ? '#6A6670' : '#BDB7AE';
        // People tick their own jobs; parents can tick anyone's.
        const canTick = isParent || j.memberId === meId;
        return (
          <Card key={j.id} style={[{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }, waiting && { borderColor: '#E9C88F' }]}>
            <Pressable
              onPress={() => canTick && tickJob(j.id)}
              disabled={!canTick}
              accessibilityRole="checkbox"
              accessibilityLabel={j.title}
              accessibilityState={{ checked: done || waiting, disabled: !canTick }}
              hitSlop={8}
              style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: ring, backgroundColor: done || waiting ? ring : 'transparent', alignItems: 'center', justifyContent: 'center' }}
            >
              {done || waiting ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
            </Pressable>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="bodyStrong" color={done ? p.sub : p.ink} style={{ textDecorationLine: done ? 'line-through' : 'none' }}>{j.title}</Txt>
              <Txt variant="small">
                {relativeDay(j.due)} · {REPEATS.find((r) => r.value === j.repeat)?.label}{j.points ? ` · ${j.points} pts` : ''}
              </Txt>
              {waiting ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
                  <Txt variant="smallStrong" color={p.warn}>Waiting for a check</Txt>
                  {isParent ? <Button label="Approve" onPress={() => approveJob(j.id)} style={{ minHeight: 34, borderRadius: 17, paddingHorizontal: 12 }} /> : null}
                </View>
              ) : null}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 10 }}>
              <MemberTag member={byId[j.memberId]} />
              {isParent ? (
                <Pressable onPress={() => remove('jobs', j.id)} accessibilityRole="button" accessibilityLabel={`Delete ${j.title}`} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={p.sub} />
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
