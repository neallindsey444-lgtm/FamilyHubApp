import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Button, Card, Empty, Screen, Txt, styles } from '../../components/ui';
import { useMemberMap } from '../../data/hooks';
import { useStore } from '../../data/store';
import { shortDate, timeAgo, toKey } from '../../lib/dates';
import { usePalette } from '../../theme/theme';

export default function Lists() {
  const p = usePalette();
  const lists = useStore((s) => s.lists);
  const items = useStore((s) => s.items);
  const meId = useStore((s) => s.meId);
  const addList = useStore((s) => s.addList);
  const byId = useMemberMap();

  const rows = useMemo(
    () =>
      lists
        .map((l) => {
          const its = items.filter((i) => i.listId === l.id);
          const lastChange = [l.updatedAt, ...its.map((i) => i.updatedAt)].sort().pop() ?? l.updatedAt;
          return { l, its, lastChange };
        })
        .sort((a, b) => b.lastChange.localeCompare(a.lastChange)),
    [lists, items],
  );

  const newList = () => {
    const id = addList('');
    router.push({ pathname: '/list/[id]', params: { id, fresh: '1' } });
  };

  return (
    <Screen>
      <View style={styles.between}>
        <Txt variant="title" accessibilityRole="header">Lists</Txt>
        <Button label="New list" icon="add" onPress={newList} style={{ minHeight: 42, borderRadius: 21 }} />
      </View>
      {rows.length === 0 ? <Empty text="No lists yet. Start one with New list." /> : null}
      {rows.map(({ l, its, lastChange }) => {
        const done = its.filter((i) => i.done).length;
        const open = its.filter((i) => !i.done);
        const forMe = open.filter((i) => i.tags.includes(meId)).length;
        const pct = its.length ? done / its.length : 0;
        return (
          <Card
            key={l.id}
            onPress={() => router.push(`/list/${l.id}`)}
            accessibilityLabel={l.title || 'Untitled list'}
            style={[{ gap: 10 }, forMe ? { borderColor: p.accentText, borderWidth: 1.5 } : null]}
          >
            <View style={[styles.between, { alignItems: 'flex-start' }]}>
              <View style={{ flex: 1, gap: 3 }}>
                {l.title ? (
                  <Txt variant="section">{l.title}</Txt>
                ) : (
                  <Txt variant="section" color={p.sub} style={{ fontStyle: 'italic' }}>Untitled · {shortDate(toKey(new Date(l.createdAt)))}</Txt>
                )}
                <Txt variant="small">Started by {byId[l.createdBy]?.name ?? 'someone'} · updated {timeAgo(lastChange)}</Txt>
              </View>
              {forMe ? (
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: p.accentSoft }}>
                  <Txt variant="smallStrong" color={p.accentText}>{forMe} for you</Txt>
                </View>
              ) : null}
            </View>
            {open.length ? (
              <Txt variant="small" color={p.ink} numberOfLines={2}>
                {open.slice(0, 5).map((i) => i.name).join(', ')}{open.length > 5 ? ` +${open.length - 5}` : ''}
              </Txt>
            ) : (
              <Txt variant="small">{its.length ? 'All got!' : 'Nothing on it yet'}</Txt>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: p.segment, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round(pct * 100)}%`, height: 6, backgroundColor: p.accent }} />
              </View>
              <Txt variant="small">{done} of {its.length}</Txt>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
