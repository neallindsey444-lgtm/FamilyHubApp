import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Check, Chip, Field, Ionicons, MemberTag, Rows, Screen, Section, TopBar, Txt, styles } from '../components/ui';
import { openLink } from '../components/LinkText';
import { useMemberMap, useMembers } from '../data/hooks';
import { useStore } from '../data/store';
import { addDays, dayShort, longDate, shortDate, todayKey, weekDays } from '../lib/dates';
import { newId } from '../lib/id';
import { cleanLink, linkSite } from '../lib/links';
import { findMeal, ingredientsToText, scaleIngredients, sameItemKey, suggestMeals, textToIngredients } from '../lib/mealShopping';
import type { Ingredient } from '../data/types';
import { usePalette } from '../theme/theme';

export default function Meals() {
  const p = usePalette();
  const meals = useStore((s) => s.meals);
  const lists = useStore((s) => s.lists);
  const items = useStore((s) => s.items);
  const meId = useStore((s) => s.meId);
  const { saveMeal, clearMeal, toggleIngredient } = useStore.getState();
  const members = useMembers();
  const byId = useMemberMap();

  const [day, setDay] = useState(todayKey());
  const days = weekDays(day);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [cookId, setCookId] = useState(meId);
  const [serves, setServes] = useState(4);
  const [ingredientText, setIngredientText] = useState('');
  const [link, setLink] = useState('');
  const [filledLink, setFilledLink] = useState('');
  /** What Kinly filled in, so choosing another meal can replace it (but never what was typed by hand). */
  const [filled, setFilled] = useState<{ text: string; base: Ingredient[]; serves: number; title: string; ours: boolean } | null>(null);

  const byDate = useMemo(() => Object.fromEntries(meals.map((m) => [m.date, m])), [meals]);
  const meal = byDate[day];
  const past = day < todayKey();
  const sentList = meal?.sentToListId ? lists.find((l) => l.id === meal.sentToListId) : undefined;
  const suggestions = useMemo(() => (editing ? suggestMeals(title, meals) : []), [editing, title, meals]);

  // Ingredients already bought for this meal, or waiting on the list.
  const shopping = useMemo(() => {
    const at = new Map<string, 'bought' | 'list'>();
    for (const it of items) {
      if (meal && it.forMeals?.some((x) => x.mealId === meal.id)) at.set(sameItemKey(it.name), it.done ? 'bought' : 'list');
    }
    return at;
  }, [items, meal]);
  const statusOf = (g: Ingredient) => {
    const at = shopping.get(sameItemKey(g.name));
    if (at === 'bought') return 'Bought';
    if (g.have) return g.cupboard ? 'In the cupboard' : 'Got it';
    return at === 'list' ? 'On the list' : 'Need';
  };
  const onList = meal?.ingredients.filter((g) => statusOf(g) === 'On the list').length ?? 0;

  const fill = (name: string, people: number, replace = false) => {
    if (!replace && ingredientText.trim() && ingredientText !== filled?.text) return; // Typed by hand: leave it.
    const found = findMeal(name, meals);
    if (!found) {
      if (filled) {
        setFilled(null);
        setIngredientText('');
      }
      return;
    }
    const text = ingredientsToText(scaleIngredients(found.ingredients, found.serves, people));
    setFilled({ text, base: found.ingredients, serves: found.serves, title: found.title, ours: found.ours });
    setIngredientText(text);
  };

  const linkUrl = cleanLink(link);
  const badLink = Boolean(link.trim()) && !linkUrl;

  const changeTitle = (t: string) => {
    setTitle(t);
    if (!link.trim() || link === filledLink) {
      const known = findMeal(t, meals)?.link ?? '';
      setLink(known);
      setFilledLink(known);
    }
    fill(t, serves);
  };

  const changeServes = (n: number) => {
    const people = Math.min(20, Math.max(1, n));
    if (filled && ingredientText === filled.text) fill(title, people);
    else setIngredientText(ingredientsToText(scaleIngredients(textToIngredients(ingredientText, []), serves, people)));
    setServes(people);
  };

  const startEdit = () => {
    const latest = [...meals].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    setTitle(meal?.title ?? '');
    setCookId(meal?.cookId ?? meId);
    setLink(meal?.link ?? '');
    setFilledLink(meal?.link ?? '');
    setServes(meal?.serves ?? latest?.serves ?? (members.length > 1 ? members.length : 4));
    const text = ingredientsToText(meal?.ingredients ?? []);
    setIngredientText(text);
    // Changing the meal's name later should bring in the new meal's ingredients.
    setFilled(meal ? { text, base: meal.ingredients, serves: meal.serves, title: meal.title, ours: true } : null);
    setEditing(true);
  };

  const save = () => {
    if (!title.trim() || badLink) return;
    // Remember which of these are cupboard staples, and what was ticked for this same meal.
    const sameMeal = meal?.title.trim().toLowerCase() === title.trim().toLowerCase();
    const known = [...(filled?.base ?? []), ...(sameMeal ? meal.ingredients : [])];
    saveMeal({
      id: meal?.id ?? newId(),
      date: day,
      title: title.trim(),
      cookId,
      serves,
      ingredients: textToIngredients(ingredientText, known),
      ...(linkUrl ? { link: linkUrl } : {}),
      sentToListId: meal?.sentToListId ?? null,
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
      <Txt variant="small">Tap a day and choose a meal. What you need goes on the shopping list by itself.</Txt>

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
          <Field label="Meal" value={title} onChangeText={changeTitle} placeholder="e.g. Spaghetti bolognese" />
          {suggestions.length ? (
            <View style={styles.wrap}>
              {suggestions.map((t) => (
                <Chip key={t} label={t} selected={false} onPress={() => changeTitle(t)} />
              ))}
            </View>
          ) : null}
          <View style={styles.between}>
            <Txt variant="smallStrong" color={p.sub}>How many people?</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Fewer people" hitSlop={6} onPress={() => changeServes(serves - 1)} style={{ padding: 6 }}>
                <Ionicons name="remove-circle-outline" size={26} color={p.accentText} />
              </Pressable>
              <Txt variant="bodyStrong" style={{ minWidth: 22, textAlign: 'center' }}>{serves}</Txt>
              <Pressable accessibilityRole="button" accessibilityLabel="More people" hitSlop={6} onPress={() => changeServes(serves + 1)} style={{ padding: 6 }}>
                <Ionicons name="add-circle-outline" size={26} color={p.accentText} />
              </Pressable>
            </View>
          </View>
          <Txt variant="smallStrong" color={p.sub}>Who's cooking?</Txt>
          <View style={styles.wrap}>
            {members.map((m) => (
              <Chip key={m.id} label={m.name} selected={cookId === m.id} onPress={() => setCookId(m.id)} color={m.color} tint={m.tint} />
            ))}
          </View>
          <Field label="Ingredients (one per line)" value={ingredientText} onChangeText={setIngredientText} placeholder={'Beef mince – 500 g\nSpaghetti\nChopped tomatoes – 2 tins'} multiline />
          <Txt variant="small">
            {filled && ingredientText === filled.text && !(meal && filled.title === meal.title)
              ? `Filled in from ${filled.ours ? 'the last time you had it' : 'Kinly’s recipes'}. Change anything you like.`
              : title.trim() && !ingredientText.trim()
                ? 'Kinly doesn’t know this one yet. Add the ingredients once and it will remember them.'
                : past
                  ? 'This day has gone, so nothing will be added to the shopping list.'
                  : 'Anything you don’t already have goes on the shopping list when you save.'}
          </Txt>
          <Field label="Recipe link (optional)" value={link} onChangeText={setLink} placeholder="Paste a web link" keyboardType="url" autoCapitalize="none" />
          {badLink ? <Txt variant="small" color={p.warn}>That doesn’t look like a web link. Copy it again from the page, or clear it.</Txt> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Cancel" kind="outline" onPress={() => setEditing(false)} style={{ flex: 1 }} />
            <Button label="Save" onPress={save} disabled={!title.trim() || badLink} style={{ flex: 1 }} />
          </View>
          {meal ? <Button label="Clear this day" kind="quiet" onPress={() => { clearMeal(meal.id); setEditing(false); }} /> : null}
        </Card>
      ) : meal ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.between}>
            <Txt variant="section" style={{ flex: 1 }}>{meal.title}</Txt>
            <Pressable onPress={startEdit} accessibilityRole="button" accessibilityLabel="Edit meal" hitSlop={8}>
              <Txt variant="smallStrong" color={p.accentText}>Edit</Txt>
            </Pressable>
          </View>
          <Txt variant="small">
            For {meal.serves}. {meal.ingredients.length ? 'Tick anything you’ve already got and it comes off the shopping list.' : 'Tap Edit to add the ingredients.'}
          </Txt>
          {meal.ingredients.map((g) => {
            const status = statusOf(g);
            const got = g.have || status === 'Bought';
            return (
              <Pressable key={g.name} onPress={() => toggleIngredient(meal.id, g.name)} disabled={status === 'Bought'} style={[styles.between, { minHeight: 40 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Check checked={got} onPress={() => status !== 'Bought' && toggleIngredient(meal.id, g.name)} label={g.name} />
                  <Txt style={{ flex: 1 }}>{g.name}{g.qty ? <Txt variant="small">  {g.qty}</Txt> : null}</Txt>
                </View>
                <Txt variant="smallStrong" color={status === 'On the list' ? p.accentText : p.sub}>{status}</Txt>
              </Pressable>
            );
          })}
          {meal.link && cleanLink(meal.link) ? (
            <Button label={`Open recipe · ${linkSite(meal.link)}`} icon="open-outline" kind="outline" onPress={() => openLink(cleanLink(meal.link!)!)} />
          ) : null}
          {sentList && onList ? (
            <Button label={`${onList} on ${sentList.title || 'the shopping list'}`} icon="bag-handle-outline" kind="outline" onPress={() => router.push(`/list/${sentList.id}`)} />
          ) : null}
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
