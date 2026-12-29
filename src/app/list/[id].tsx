import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Check, Chip, Empty, Field, Ionicons, MemberTag, TopBar, Txt, styles } from '../../components/ui';
import { LinkText } from '../../components/LinkText';
import { useMemberMap, useMembers } from '../../data/hooks';
import { useStore } from '../../data/store';
import { usePalette } from '../../theme/theme';

export default function ListScreen() {
  const p = usePalette();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const list = useStore((s) => s.lists.find((l) => l.id === id));
  const allItems = useStore((s) => s.items);
  const meId = useStore((s) => s.meId);
  const { addItem, toggleItem, removeItem, renameList, remove } = useStore.getState();
  const members = useMembers();
  const byId = useMemberMap();

  const items = useMemo(
    () => allItems.filter((i) => i.listId === id).sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt)),
    [allItems, id],
  );
  const [title, setTitle] = useState(list?.title ?? '');
  const [editingTitle, setEditingTitle] = useState(fresh === '1');
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [message, setMessage] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  // A brand-new list left with no title and no items is tidied away.
  useEffect(() => {
    if (fresh !== '1') return;
    return () => {
      const s = useStore.getState();
      const l = s.lists.find((x) => x.id === id);
      if (l && !l.title && !s.items.some((i) => i.listId === id)) s.remove('lists', id);
    };
  }, [fresh, id]);

  if (!list) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg, padding: 20 }}>
        <TopBar backLabel="Lists" />
        <Empty text="This list has been deleted." />
      </SafeAreaView>
    );
  }

  const add = () => {
    if (!name.trim()) return;
    addItem(list.id, name, qty, message, tags);
    setName('');
    setQty('');
    setMessage('');
    setTags([]);
  };

  const saveTitle = () => {
    renameList(list.id, title);
    setEditingTitle(false);
  };

  const deleteList = () => {
    const go = () => {
      items.forEach((i) => remove('items', i.id));
      remove('lists', list.id);
      router.back();
    };
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Delete this list for everyone?')) go();
    } else {
      Alert.alert('Delete this list?', 'It will be removed for everyone in the family.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: go },
      ]);
    }
  };

  const doneCount = items.filter((i) => i.done).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
          <TopBar
            backLabel="Lists"
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <Txt variant="smallStrong" color={p.sub}>{doneCount} of {items.length} got</Txt>
                <Pressable onPress={deleteList} accessibilityRole="button" accessibilityLabel="Delete list" hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={p.danger} />
                </Pressable>
              </View>
            }
          />
          {editingTitle ? (
            <View style={{ gap: 8 }}>
              <Field label="List title (optional)" value={title} onChangeText={setTitle} placeholder="e.g. School ingredients" />
              <Button label="Save title" kind="outline" onPress={saveTitle} />
            </View>
          ) : (
            <Pressable onPress={() => setEditingTitle(true)} accessibilityRole="button" accessibilityLabel="Edit list title" style={{ gap: 4 }}>
              <Txt variant="heading">{list.title || 'Untitled list'}</Txt>
              <Txt variant="small">Title optional · tap to change · shared with everyone</Txt>
            </Pressable>
          )}

          {items.length === 0 ? <Empty text="Nothing on this list yet. Add the first item below." /> : null}
          {items.map((it) => (
            <Card key={it.id} style={{ flexDirection: 'row', gap: 12, opacity: it.done ? 0.75 : 1 }}>
              <Check checked={it.done} onPress={() => toggleItem(it.id)} label={`${it.name}: ${it.done ? 'got' : 'not got yet'}`} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={styles.between}>
                  <Txt variant="bodyStrong" style={{ flex: 1, textDecorationLine: it.done ? 'line-through' : 'none' }}>{it.name}</Txt>
                  {it.qty ? <Txt variant="small">{it.qty}</Txt> : null}
                </View>
                {it.message ? (
                  <View style={{ padding: 10, borderRadius: 12, borderTopLeftRadius: 4, backgroundColor: p.segment }}>
                    <LinkText text={it.message} />
                  </View>
                ) : null}
                <View style={[styles.wrap, { alignItems: 'center', gap: 6 }]}>
                  <Txt variant="small">{it.auto ? 'from the meal planner' : `by ${it.addedBy === meId ? 'you' : byId[it.addedBy]?.name ?? 'someone'}`}</Txt>
                  {it.tags.map((t) => <MemberTag key={t} member={byId[t]} prefix="@" />)}
                </View>
              </View>
              {it.addedBy === meId || it.auto ? (
                <Pressable onPress={() => removeItem(it.id)} accessibilityRole="button" accessibilityLabel={`Remove ${it.name}`} hitSlop={8}>
                  <Ionicons name="close" size={18} color={p.sub} />
                </Pressable>
              ) : null}
            </Card>
          ))}
        </ScrollView>

        <View style={{ padding: 16, paddingBottom: 20, gap: 10, backgroundColor: p.surface, borderTopWidth: 1, borderColor: p.line, borderTopLeftRadius: 22, borderTopRightRadius: 22 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Add an item…"
              placeholderTextColor={p.dark ? '#8A8690' : '#76737A'}
              accessibilityLabel="Item"
              onSubmitEditing={add}
              returnKeyType="done"
              style={{ flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, borderColor: p.line, borderRadius: 12, paddingHorizontal: 12, color: p.ink, backgroundColor: p.field, fontSize: 15 * p.scale }}
            />
            <TextInput
              value={qty}
              onChangeText={setQty}
              placeholder="Qty"
              placeholderTextColor={p.dark ? '#8A8690' : '#76737A'}
              accessibilityLabel="Quantity"
              style={{ width: 84, minHeight: 44, borderWidth: 1, borderColor: p.line, borderRadius: 12, paddingHorizontal: 12, color: p.ink, backgroundColor: p.field, fontSize: 15 * p.scale }}
            />
          </View>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Message or link (optional)"
            placeholderTextColor={p.dark ? '#8A8690' : '#76737A'}
            accessibilityLabel="Message"
            style={{ minHeight: 44, borderWidth: 1, borderColor: p.line, borderRadius: 12, paddingHorizontal: 12, color: p.ink, backgroundColor: p.field, fontSize: 15 * p.scale }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt variant="smallStrong" color={p.sub}>Tag</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} style={{ flex: 1 }}>
              {members.filter((m) => m.id !== meId).map((m) => (
                <Chip
                  key={m.id}
                  label={m.name}
                  selected={tags.includes(m.id)}
                  onPress={() => setTags((t) => (t.includes(m.id) ? t.filter((x) => x !== m.id) : [...t, m.id]))}
                  color={m.color}
                  tint={m.tint}
                />
              ))}
            </ScrollView>
            <Button label="Add" onPress={add} disabled={!name.trim()} style={{ minHeight: 42, borderRadius: 21 }} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
