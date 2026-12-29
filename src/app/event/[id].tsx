import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import {
  Avatar, Button, Chip, Field, Ionicons, Rows, Screen, Section, ToggleRow, TopBar, Txt, styles,
} from '../../components/ui';
import { LinkButtons } from '../../components/LinkText';
import { useMemberMap, useMembers } from '../../data/hooks';
import { useStore } from '../../data/store';
import { addDays, isValidTime, leadLabel, longDate, todayKey, timeAgo } from '../../lib/dates';
import { LEAD_OPTIONS } from '../../lib/events';
import { newId } from '../../lib/id';
import { usePalette } from '../../theme/theme';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

export default function EventScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ id: string; date?: string }>();
  const existing = useStore((s) => s.events.find((e) => e.id === params.id));
  const meId = useStore((s) => s.meId);
  const saveEvent = useStore((s) => s.saveEvent);
  const remove = useStore((s) => s.remove);
  const members = useMembers();
  const byId = useMemberMap();
  const isNew = !existing;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [memberId, setMemberId] = useState<string | null>(existing ? existing.memberId : meId);
  const [date, setDate] = useState(existing?.date ?? params.date ?? todayKey());
  const [start, setStart] = useState(existing?.start ?? '09:00');
  const [end, setEnd] = useState(existing?.end ?? '10:00');
  const [place, setPlace] = useState(existing?.place ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [repeatWeekly, setRepeatWeekly] = useState(existing?.repeatWeekly ?? false);
  const [alerts, setAlerts] = useState<string[]>(existing?.alertMemberIds ?? [meId]);
  const [lead, setLead] = useState(existing?.leadMinutes ?? 30);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!title.trim()) return setError('Give the event a name.');
    if (!isValidTime(start) || !isValidTime(end)) return setError('Times need to look like 09:30 (24-hour clock).');
    if (end < start) return setError('The end time is before the start time.');
    saveEvent({
      id: existing?.id ?? newId(),
      title: title.trim(), memberId, date, start, end,
      place: place.trim(), note: note.trim(), repeatWeekly,
      alertMemberIds: alerts, leadMinutes: lead,
    });
    router.back();
  };

  const toggleAlert = (id: string, on: boolean) =>
    setAlerts((a) => (on ? [...new Set([...a, id])] : a.filter((x) => x !== id)));

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar
        backLabel="Back"
        right={
          existing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete event"
              hitSlop={8}
              onPress={() => confirm('Delete this event?', 'It will be removed for everyone in the family.', () => {
                remove('events', existing.id);
                router.back();
              })}
            >
              <Ionicons name="trash-outline" size={22} color={p.danger} />
            </Pressable>
          ) : null
        }
      />
      <Txt variant="heading" accessibilityRole="header">{isNew ? 'New event' : 'Event'}</Txt>

      <Field label="What's happening?" value={title} onChangeText={setTitle} placeholder="e.g. Swimming lesson" />

      <Section title="Who it's for">
        <View style={styles.wrap}>
          <Chip label="Everyone" selected={memberId === null} onPress={() => setMemberId(null)} />
          {members.map((m) => (
            <Chip key={m.id} label={m.name} selected={memberId === m.id} onPress={() => setMemberId(m.id)} color={m.color} tint={m.tint} />
          ))}
        </View>
      </Section>

      <Section title="When">
        <View style={[styles.between, { backgroundColor: p.surface, borderColor: p.line, borderWidth: 1, borderRadius: 14, padding: 6 }]}>
          <Pressable accessibilityLabel="Day before" onPress={() => setDate(addDays(date, -1))} style={{ padding: 10 }} hitSlop={6}>
            <Ionicons name="chevron-back" size={20} color={p.ink} />
          </Pressable>
          <Txt variant="bodyStrong">{longDate(date)}</Txt>
          <Pressable accessibilityLabel="Day after" onPress={() => setDate(addDays(date, 1))} style={{ padding: 10 }} hitSlop={6}>
            <Ionicons name="chevron-forward" size={20} color={p.ink} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="Starts" value={start} onChangeText={setStart} placeholder="09:00" keyboardType="numbers-and-punctuation" /></View>
          <View style={{ flex: 1 }}><Field label="Ends" value={end} onChangeText={setEnd} placeholder="10:00" keyboardType="numbers-and-punctuation" /></View>
        </View>
        <Rows>
          <ToggleRow title="Repeat every week" value={repeatWeekly} onChange={setRepeatWeekly} />
        </Rows>
      </Section>

      <Field label="Where (optional)" value={place} onChangeText={setPlace} placeholder="e.g. Leisure centre" />
      <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="e.g. Goggles are in the blue bag" multiline />
      <LinkButtons text={note} />

      <Section title="Who gets an alert">
        <Txt variant="small">Their phones remind them, even offline.</Txt>
        <Rows>
          {members.map((m) => (
            <ToggleRow
              key={m.id}
              left={<Avatar member={m} />}
              title={m.name}
              subtitle={alerts.includes(m.id) ? (lead ? `${leadLabel(lead)} before` : 'When it starts') : 'No alert'}
              value={alerts.includes(m.id)}
              onChange={(on) => toggleAlert(m.id, on)}
            />
          ))}
        </Rows>
      </Section>

      <Section title="Remind them">
        <View style={styles.wrap}>
          {LEAD_OPTIONS.map((m) => (
            <Chip key={m} label={leadLabel(m)} selected={lead === m} onPress={() => setLead(m)} />
          ))}
        </View>
      </Section>

      {error ? <Txt variant="smallStrong" color={p.danger}>{error}</Txt> : null}
      <Button label={isNew ? 'Add event' : 'Save changes'} onPress={save} />
      {existing ? (
        <Txt variant="small" style={{ textAlign: 'center' }}>
          Last changed by {byId[existing.updatedBy]?.name ?? 'someone'}, {timeAgo(existing.updatedAt)}
        </Txt>
      ) : null}
    </Screen>
  );
}
