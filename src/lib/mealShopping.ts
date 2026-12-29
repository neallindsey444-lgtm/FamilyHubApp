// Works out what a planned meal needs, and what that means for the shopping
// list. Nothing here touches the store, so it's easy to follow and to test.
import { RECIPES, RECIPE_SERVES } from '../data/recipes';
import type { Ingredient, ListItem, Meal, MealPart } from '../data/types';

// ── Finding a meal by name ────────────────────────────────────────────────

const words = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** How many letters differ between two names; two swapped letters count as one slip. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

export interface KnownMeal {
  title: string;
  serves: number;
  ingredients: Ingredient[];
  /** From this family's own past meals, not the built-in book. */
  ours: boolean;
  link?: string;
}

interface Entry {
  meal: KnownMeal;
  names: string[];
}

/** The family's own meals first (as they last made them), then the built-in book. */
function knownMeals(meals: Meal[]): Entry[] {
  const out: Entry[] = [];
  const seen = new Set<string>();
  const book = RECIPES.map((r) => ({ r, names: [r.title, ...r.aliases].map(words) }));
  const replaced = new Set<string>();
  for (const m of [...meals].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
    const key = words(m.title);
    if (!key || seen.has(key) || !m.ingredients.length) continue;
    // Their "Lasagne" also answers to "lasagna", in place of the built-in one.
    const same = book.find((b) => b.names.includes(key));
    // Meals planned before Kinly had amounts: its own recipe is more use.
    if (same && m.ingredients.every((g) => g.qty === undefined)) continue;
    seen.add(key);
    const ingredients = m.ingredients.map((g) => ({ ...g, have: g.cupboard ?? false }));
    out.push({ meal: { title: m.title, serves: m.serves || RECIPE_SERVES, ingredients, ours: true, link: m.link }, names: [key, ...(same && !replaced.has(same.r.title) ? same.names : [])] });
    if (same) replaced.add(same.r.title);
  }
  for (const { r, names } of book) {
    if (replaced.has(r.title)) continue;
    out.push({ meal: { title: r.title, serves: RECIPE_SERVES, ingredients: r.ingredients, ours: false }, names });
  }
  return out;
}

/** The meal someone means by what they typed, allowing for small spelling slips. */
export function findMeal(typed: string, meals: Meal[]): KnownMeal | null {
  const q = words(typed);
  if (q.length < 3) return null;
  const all = knownMeals(meals);
  const exact = all.find((e) => e.names[0] === q) ?? all.find((e) => e.names.includes(q));
  if (exact) return exact.meal;
  let best: KnownMeal | null = null;
  let bestDistance = Math.floor(q.length * 0.15) + 1;
  for (const e of all) {
    for (const n of e.names) {
      if (Math.abs(n.length - q.length) >= bestDistance) continue;
      const d = distance(q, n);
      if (d < bestDistance) {
        bestDistance = d;
        best = e.meal;
      }
    }
  }
  return best;
}

/** Meals to offer while typing; the family's favourites when nothing is typed. */
export function suggestMeals(typed: string, meals: Meal[], max = 6): string[] {
  const q = words(typed);
  const all = knownMeals(meals);
  const hits = q ? all.filter((e) => e.names.some((n) => n.startsWith(q) || n.includes(` ${q}`))) : all;
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const e of hits) {
    const key = words(e.meal.title);
    if (seen.has(key) || key === q) continue;
    seen.add(key);
    titles.push(e.meal.title);
    if (titles.length === max) break;
  }
  return titles;
}

// ── Amounts ───────────────────────────────────────────────────────────────

interface Amount {
  n: number;
  unit: string;
}

function parseAmount(qty: string): Amount | null {
  const m = /^(\d+(?:\.\d+)?)\s*([a-z ]*)$/i.exec(qty.trim());
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2].trim().toLowerCase();
  if (unit === 'kg') return { n: n * 1000, unit: 'g' };
  if (unit === 'l' || unit === 'litre' || unit === 'litres') return { n: n * 1000, unit: 'ml' };
  // "1 tin" and "2 tins" are the same unit.
  return { n, unit: { loaves: 'loaf', bunches: 'bunch' }[unit] ?? (unit.length > 3 ? unit.replace(/s$/, '') : unit) };
}

function showAmount({ n, unit }: Amount): string {
  if (unit === 'g' || unit === 'ml') {
    if (n >= 1000) return `${Number((n / 1000).toFixed(2))} ${unit === 'g' ? 'kg' : 'litres'}`;
    return `${n} ${unit}`;
  }
  if (!unit) return String(n);
  const plural = n > 1 ? { loaf: 'loaves', bunch: 'bunches' }[unit] ?? `${unit}s` : unit;
  return `${n} ${plural}`;
}

/** Changes an amount for a different number of people, rounding up to something you can buy. */
export function scaleQty(qty: string | undefined, from: number, to: number): string {
  if (!qty) return '';
  const a = parseAmount(qty);
  if (!a || from === to || !from) return qty;
  const n = (a.n * to) / from;
  const weighed = a.unit === 'g' || a.unit === 'ml';
  // Countable things only round up when you'd really be short: 1 jar still does for 5 people.
  return showAmount({ n: weighed ? Math.ceil(n / 10 - 1e-9) * 10 : Math.max(1, Math.ceil(n - 0.3)), unit: a.unit });
}

export function scaleIngredients(list: Ingredient[], from: number, to: number): Ingredient[] {
  return list.map((g) => ({ ...g, qty: scaleQty(g.qty, from, to) }));
}

/** "500 g" and "250 g" become "750 g"; amounts that don't add up are shown side by side. */
export function addQtys(qtys: string[]): string {
  const totals: Amount[] = [];
  const other: string[] = [];
  for (const q of qtys.filter(Boolean)) {
    const a = parseAmount(q);
    if (!a) {
      if (!other.includes(q)) other.push(q);
      continue;
    }
    const same = totals.find((t) => t.unit === a.unit);
    if (same) same.n += a.n;
    else totals.push(a);
  }
  return [...totals.map(showAmount), ...other].join(' + ');
}

// ── Ingredients as typed ──────────────────────────────────────────────────

export function ingredientsToText(list: Ingredient[]): string {
  return list.map((g) => (g.qty ? `${g.name} – ${g.qty}` : g.name)).join('\n');
}

const UNITS = 'kg|g|ml|l|litres?|tins?|cans?|packs?|packets?|jars?|bottles?|bags?|bunch(?:es)?|loaf|loaves|bulbs?|tubes?|rashers?|slices?';

/** Understands "Beef mince – 500 g", "500g beef mince", "2 tins of tomatoes" and plain names. */
export function textToIngredients(text: string, before: Ingredient[]): Ingredient[] {
  const old = new Map(before.map((g) => [sameItemKey(g.name), g]));
  const out = new Map<string, Ingredient>();
  for (const line of text.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)) {
    let name = line;
    let qty = '';
    const after = /^(.+?)\s+[–—-]\s+(.+)$/.exec(line);
    const front = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(${UNITS})?\\s+(?:of\\s+)?(.+)$`, 'i').exec(line);
    if (after) [, name, qty] = after;
    else if (front) {
      name = front[3];
      qty = [front[1], front[2]?.toLowerCase()].filter(Boolean).join(' ');
    }
    name = name.charAt(0).toUpperCase() + name.slice(1);
    const key = sameItemKey(name);
    const was = old.get(key);
    out.set(key, { name, qty, have: was?.have ?? false, cupboard: was?.cupboard ?? false });
  }
  return [...out.values()];
}

// ── Keeping the shopping list in step ─────────────────────────────────────

/** "Onion" and "onions" are the same thing to buy. */
export function sameItemKey(name: string): string {
  return words(name).replace(/(tomato|potato)es\b/g, '$1').replace(/([a-rt-z])s\b/g, '$1');
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function dayOf(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return DAY[new Date(y, m - 1, d).getDay()];
}

function describe(parts: MealPart[]): string {
  const names = [...parts].sort((a, b) => a.date.localeCompare(b.date)).map((x) => `${x.title} (${dayOf(x.date)})`);
  return `For ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}`;
}

export interface ShoppingChange {
  /** Items to add or update; new ones have no id yet. */
  put: (Omit<ListItem, 'id' | 'addedBy' | 'createdAt' | 'updatedAt'> & { id?: string })[];
  remove: string[];
}

/**
 * What has to change on the list so it matches `meal`.
 *  • Things already bought for this meal are never added again.
 *  • Something already on the list is shared, not added twice.
 *  • Things people added by hand are never removed or changed.
 * `only` limits it to one ingredient; `gone` means the meal was cleared.
 */
export function shoppingChanges(
  meal: Meal, items: ListItem[], listId: string, opts: { only?: string; gone?: boolean; addNew?: boolean } = {},
): ShoppingChange {
  const { only, gone = false, addNew = true } = opts;
  const change: ShoppingChange = { put: [], remove: [] };
  const inScope = (name: string) => !only || sameItemKey(only) === sameItemKey(name);
  const need = new Map(gone ? [] : meal.ingredients.filter((g) => !g.have && inScope(g.name)).map((g) => [sameItemKey(g.name), g]));

  const write = (it: ListItem, parts: MealPart[]) => {
    const next = { ...it, forMeals: parts };
    if (it.auto) {
      next.qty = addQtys(parts.map((x) => x.qty));
      next.message = describe(parts);
    }
    if (JSON.stringify([it.forMeals, it.qty, it.message]) !== JSON.stringify([next.forMeals, next.qty, next.message])) change.put.push(next);
  };

  // Take this meal off anything it no longer needs.
  for (const it of items) {
    if (it.done || !inScope(it.name) || !it.forMeals?.some((x) => x.mealId === meal.id) || need.has(sameItemKey(it.name))) continue;
    const rest = it.forMeals.filter((x) => x.mealId !== meal.id);
    if (it.auto && !rest.length) change.remove.push(it.id);
    else write(it, rest);
  }

  for (const [key, g] of need) {
    const matches = items.filter((it) => sameItemKey(it.name) === key);
    if (matches.some((it) => it.done && it.forMeals?.some((x) => x.mealId === meal.id))) continue; // Bought.
    const part: MealPart = { mealId: meal.id, title: meal.title, date: meal.date, qty: g.qty ?? '' };
    const mine = matches.find((it) => !it.done && it.forMeals?.some((x) => x.mealId === meal.id));
    const open = mine ?? matches.find((it) => !it.done && it.listId === listId);
    if (mine) write(mine, mine.forMeals!.map((x) => (x.mealId === meal.id ? part : x)));
    else if (!addNew) continue;
    else if (open) write(open, [...(open.forMeals ?? []), part]);
    else {
      change.put.push({ listId, name: g.name, qty: part.qty, message: describe([part]), tags: [], done: false, auto: true, forMeals: [part] });
    }
  }
  return change;
}
