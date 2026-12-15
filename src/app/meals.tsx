import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Check, Chip, Field, Ionicons, MemberTag, Rows, Screen, Section, TopBar, Txt, styles } from '../components/ui';
import { useMemberMap, useMembers } from '../data/hooks';
import { useStore } from '../data/store';
import { addDays, dayShort, longDate, shortDate, todayKey, weekDays } from '../lib/dates';
import { newId } from '../lib/id';
import { usePalette } from '../theme/theme';

export default function Meals() {
  const p = usePalette();
  const meals = useStore((s) => s.meals);
  const lists = useStore((s) => s.lists);
  const meId = useStore((s) => s.meId);
  const { saveMeal, toggleIngredient, sendMissingToList, remove } = useStore.getState();
  const members = useMembers();
  const byId = useMemberMap();

  const [day, setDay] = useState(todayKey());
  const days = weekDays(day);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [cookId, setCookId] = useState(meId);
  const [ingredientText, setIngredientText] = useState('');

  const byDate = useMemo(() => Object.fromEntries(meals.map((m) => [m.date, m])), [meals]);
  const meal = byDate[day];
  const missing = meal?.ingredients.filter((g) => !g.have).length ?? 0;
  const sentList = meal?.sentToListId ? lists.find((l) => l.id === meal.sentToListId) : undefined;

  const startEdit = () => {
    setTitle(meal?.title ?? '');
    setCookId(meal?.cookId ?? meId);
    setIngredientText(meal?.ingredients.map((g) => g.name).join('\n') ?? '');
    setEditing(true);
  };

  const save = () => {
    if (!title.trim()) return;
    const names = ingredientText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    const had = new Map(meal?.ingredients.map((g) => [g.name.toLowerCase(), g.have]) ?? []);
    saveMeal({
      id: meal?.id ?? newId(),
      date: day,
      title: title.trim(),
      cookId,
      serves: meal?.serves ?? members.length,
      ingredients: names.map((name) => ({ name, have: had.get(name.toLowerCase()) ?? false })),
      sentToListId: null,
    });
    setEditing(false);
  };

  const pickDay = (d: string) => {
    setDay(d);
    setEditing(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar backLabel="More" right={<Txt variant="smallStrong" color={p.sub}>Week of {shortDate(days[0])}</Txt>} />
      <View style={styles.between}>
        <Txt variant="heading" accessibilityRole="header">Meal planner</Txt>
        <View style={{ flexDirection: 'row' }}>
          <Pressable accessibilityLabel="Previous week" onPress={() => pickDay(addDays(day, -7))} style={{ padding: 8 }}>
            <Ionicons name="chevron-back" size={22} color={p.ink} />
          </Pressable>
          <Pressable accessibilityLabel="Next week" onPress={() => pickDay(addDays(day, 7))} style={{ padding: 8 }}>
            <Ionicons name="chevron-forward" size={22} color={p.ink} />
          </Pressable>
        </View>
      </View>
      <Txt variant="small">Tap a day to plan it, then send what’s missing to the shopping list.</Txt>

      <Rows>
        {days.map((d) => {
          const m = byDate[d];
          const sel = d === day;
          return (
            <Pressable
              key={d}
              onPress={() => pickDay(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={`${longDate(d)}: ${m?.title ?? 'nothing planned'}`}
              style={[styles.row, { minHeight: 46, paddingVertical: 8 }, sel && { backgroundColor: p.accentSoft }]}
            >
              <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: sel ? p.accent : 'transparent' }} />
              <Text style={{ width: 36, color: p.sub, fontWeight: '700', fontSize: 12 * p.scale }}>{dayShort(d)}</Text>
              <Txt variant={m ? 'bodyStrong' : 'small'} style={{ flex: 1 }} numberOfLines={1}>{m?.title ?? 'Nothing planned'}</Txt>
              {m ? <MemberTag member={byId[m.cookId]} /> : null}
            </Pressable>
          );
        })}
      </Rows>

      {editing ? (
        <Card style={{ gap: 12 }}>
          <Txt variant="section">{longDate(day)}</Txt>
          <Field label="Meal" value={title} onChangeText={setTitle} placeholder="e.g. Spaghetti bolognese" />
          <Txt variant="smallStrong" color={p.sub}>Who's cooking?</Txt>
          <View style={styles.wrap}>
            {members.map((m) => (
              <Chip key={m.id} label={m.name} selected={cookId === m.id} onPress={() => setCookId(m.id)} color={m.color} tint={m.tint} />
            ))}
          </View>
          <Field label="Ingredients (one per line)" value={ingredientText} onChangeText={setIngredientText} placeholder={'Beef mince\nSpaghetti\nChopped tomatoes'} multiline />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Cancel" kind="outline" onPress={() => setEditing(false)} style={{ flex: 1 }} />
            <Button label="Save" onPress={save} disabled={!title.trim()} style={{ flex: 1 }} />
          </View>
          {meal ? <Button label="Clear this day" kind="quiet" onPress={() => { remove('meals', meal.id); setEditing(false); }} /> : null}
        </Card>
      ) : meal ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.between}>
            <Txt variant="section" style={{ flex: 1 }}>{meal.title}</Txt>
            <Pressable onPress={startEdit} accessibilityRole="button" accessibilityLabel="Edit meal" hitSlop={8}>
              <Txt variant="smallStrong" color={p.accentText}>Edit</Txt>
            </Pressable>
          </View>
          <Txt variant="small">Tick what’s already in the cupboard.</Txt>
          {meal.ingredients.map((g) => (
            <Pressable key={g.name} onPress={() => toggleIngredient(meal.id, g.name)} style={[styles.between, { minHeight: 40 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <Check checked={g.have} onPress={() => toggleIngredient(meal.id, g.name)} label={g.name} />
                <Txt>{g.name}</Txt>
              </View>
              <Txt variant="smallStrong" color={p.sub}>{g.have ? 'Got it' : meal.sentToListId ? 'On the list' : 'Need'}</Txt>
            </Pressable>
          ))}
          {meal.sentToListId ? (
            <Button label={`Added to ${sentList?.title || 'shopping list'} ✓`} kind="outline" onPress={() => router.push(`/list/${meal.sentToListId}`)} />
          ) : (
            <Button
              label={missing ? `Add ${missing} missing to Weekly shop` : 'Nothing to buy'}
              disabled={!missing}
              onPress={() => sendMissingToList(meal.id)}
            />
          )}
        </Card>
      ) : (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Txt variant="small">Nothing planned for {longDate(day)}.</Txt>
          <Button label="Plan a meal" icon="add" onPress={startEdit} />
        </Card>
      )}
    </Screen>
  );
}
