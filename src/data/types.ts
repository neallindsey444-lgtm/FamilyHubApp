// Shared data shapes. Every synced record has an id and an updatedAt time;
// the sync layer stores each one as a row in Supabase's `records` table.

export type Role = 'parent' | 'member';

export interface Member {
  id: string;
  name: string;
  initial: string;
  /** Text colour for this person's tags and avatar. */
  color: string;
  /** Light background tint for this person's tags and avatar. */
  tint: string;
  role: Role;
  updatedAt: string;
}

export interface FamilyEvent {
  id: string;
  title: string;
  /** null means the event is for everyone. */
  memberId: string | null;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string; // HH:MM
  place: string;
  note: string;
  repeatWeekly: boolean;
  alertMemberIds: string[];
  /** Minutes before the start that alerts go off (0 = at the start). */
  leadMinutes: number;
  updatedBy: string;
  updatedAt: string;
}

export interface ShoppingList {
  id: string;
  /** Titles are optional; untitled lists show their creation date. */
  title: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListItem {
  id: string;
  listId: string;
  name: string;
  qty: string;
  message: string;
  addedBy: string;
  tags: string[];
  done: boolean;
  /** Added by the meal planner, which also updates and removes it. */
  auto?: boolean;
  /** Which planned meals need this. */
  forMeals?: MealPart[];
  createdAt: string;
  updatedAt: string;
}

/** One meal's share of a shopping list item. */
export interface MealPart {
  mealId: string;
  title: string;
  date: string; // YYYY-MM-DD
  qty: string;
}

export interface Ingredient {
  name: string;
  have: boolean;
  /** e.g. "500 g", for the number of people the meal serves. */
  qty?: string;
  /** A staple usually in the cupboard, so it isn't bought unless unticked. */
  cupboard?: boolean;
}

export interface Meal {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  cookId: string;
  serves: number;
  ingredients: Ingredient[];
  /** A web page with the recipe. */
  link?: string;
  /** The shopping list this meal's missing ingredients go on. */
  sentToListId: string | null;
  updatedAt: string;
}

export type JobStatus = 'todo' | 'waiting' | 'done';

export interface Job {
  id: string;
  title: string;
  memberId: string;
  due: string; // YYYY-MM-DD
  repeat: 'once' | 'daily' | 'weekly';
  points: number;
  status: JobStatus;
  updatedAt: string;
}

export type CheckInKind = 'arrived' | 'onway' | 'pickup';

export interface CheckIn {
  id: string;
  memberId: string;
  kind: CheckInKind;
  place: string;
  at: string; // ISO time
  updatedAt: string;
}

export interface Device {
  id: string;
  memberId: string;
  name: string;
  pushToken: string | null;
  /** Features this device doesn't want push alerts for. */
  muted: NotifyFeature[];
  lastSeen: string;
  updatedAt: string;
}

/** The synced collections, keyed by the `kind` stored in Supabase. */
export interface Collections {
  members: Member[];
  events: FamilyEvent[];
  lists: ShoppingList[];
  items: ListItem[];
  meals: Meal[];
  jobs: Job[];
  checkins: CheckIn[];
  devices: Device[];
}

export type Kind = keyof Collections;
export type RecordOf<K extends Kind> = Collections[K][number];

export const KINDS: Kind[] = ['members', 'events', 'lists', 'items', 'meals', 'jobs', 'checkins', 'devices'];

export type NotifyFeature = 'calendar' | 'lists' | 'meals' | 'jobs' | 'checkins';
