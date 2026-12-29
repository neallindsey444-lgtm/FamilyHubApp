// The app's single data store. Screens read from it and call its actions.
//
// Every change is applied on this phone straight away (so the app works
// offline) and, once the family is connected to Supabase, queued in the
// `outbox` for the sync engine (src/data/sync.ts) to send.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId, nowIso } from '../lib/id';
import { addDays, todayKey } from '../lib/dates';
import { sameItemKey, shoppingChanges, type ShoppingChange } from '../lib/mealShopping';
import { DEMO_DEVICE, DEMO_ME, emptyData, sampleData } from './sampleData';
import type {
  CheckInKind, Collections, FamilyEvent, Job, Kind, ListItem, Meal, NotifyFeature, RecordOf,
} from './types';
import type { TextSize, ThemeMode } from '../theme/theme';

export interface OutboxOp {
  kind: Kind;
  id: string;
  /** null means the record was deleted. */
  data: RecordOf<Kind> | null;
}

export interface Settings {
  accent: string;
  mode: ThemeMode;
  textSize: TextSize;
  notify: Record<NotifyFeature, boolean>;
}

export type Mode = 'demo' | 'live';

export interface SyncStatus {
  state: 'idle' | 'syncing' | 'offline' | 'error';
  lastSyncedAt: string | null;
  message: string | null;
}

/** A push message for other family members (sent only when connected). */
export interface OutgoingNotice {
  memberIds: string[];
  title: string;
  body: string;
  feature: NotifyFeature;
}

interface State extends Collections {
  mode: Mode;
  familyId: string | null;
  familyName: string;
  meId: string;
  /** This phone's record in `devices`. */
  deviceId: string | null;
  settings: Settings;
  outbox: OutboxOp[];
  sync: SyncStatus;
}

interface Actions {
  // generic
  put<K extends Kind>(kind: K, record: RecordOf<K>): void;
  remove(kind: Kind, id: string): void;
  applyRemote(kind: Kind, id: string, data: RecordOf<Kind> | null): void;
  replaceAll(data: Collections): void;
  setSync(patch: Partial<SyncStatus>): void;
  shiftOutbox(count: number): void;
  enterDemo(): void;
  enterLive(familyId: string, familyName: string, meId: string): void;
  updateSettings(patch: Partial<Settings>): void;
  setDeviceId(id: string | null): void;
  // events
  saveEvent(e: Omit<FamilyEvent, 'updatedAt' | 'updatedBy'>): void;
  // lists
  addList(title: string): string;
  renameList(id: string, title: string): void;
  addItem(listId: string, name: string, qty: string, message: string, tags: string[]): void;
  toggleItem(id: string): void;
  removeItem(id: string): void;
  // meals
  saveMeal(m: Omit<Meal, 'updatedAt'>): void;
  clearMeal(mealId: string): void;
  toggleIngredient(mealId: string, name: string): void;
  // jobs
  saveJob(j: Omit<Job, 'updatedAt'>): void;
  tickJob(id: string): void;
  approveJob(id: string): void;
  // check-ins
  checkIn(kind: CheckInKind, place: string): void;
}

export type Store = State & Actions;

const DEFAULT_SETTINGS: Settings = {
  accent: '#1F6F64',
  mode: 'auto',
  textSize: 'default',
  notify: { calendar: true, lists: true, meals: false, jobs: true, checkins: true },
};

/** Set by the sync engine so actions can push notices to the family. */
let noticeSender: ((n: OutgoingNotice) => void) | null = null;
export function setNoticeSender(fn: typeof noticeSender) {
  noticeSender = fn;
}

const WEEKLY_SHOP = 'Weekly shop';

function stamp<T extends { updatedAt: string }>(r: T): T {
  return { ...r, updatedAt: nowIso() };
}

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const put: Actions['put'] = (kind, record) => {
        set((s) => {
          const list = s[kind] as RecordOf<typeof kind>[];
          const exists = list.some((r) => r.id === record.id);
          const next = exists ? list.map((r) => (r.id === record.id ? record : r)) : [...list, record];
          return {
            [kind]: next,
            outbox: s.mode === 'live' ? [...s.outbox, { kind, id: record.id, data: record }] : s.outbox,
          } as Partial<State>;
        });
      };
      const notify = (n: OutgoingNotice) => {
        if (get().mode === 'live' && n.memberIds.length) noticeSender?.(n);
      };
      const applyShopping = (change: ShoppingChange) => {
        const now = nowIso();
        for (const id of change.remove) get().remove('items', id);
        for (const it of change.put) {
          const was = it.id ? get().items.find((x) => x.id === it.id) : undefined;
          put('items', { ...it, id: it.id ?? newId(), addedBy: was?.addedBy ?? get().meId, createdAt: was?.createdAt ?? now, updatedAt: now });
        }
      };
      /** Puts what a meal needs on the shopping list, and takes off what it doesn't. */
      const shopFor = (mealId: string, only?: string) => {
        const m = get().meals.find((x) => x.id === mealId);
        if (!m) return;
        const addNew = m.date >= todayKey(); // Don't shop for days that have gone.
        const { lists } = get();
        let listId =
          lists.find((l) => l.id === m.sentToListId)?.id ?? lists.find((l) => l.title.trim().toLowerCase() === WEEKLY_SHOP.toLowerCase())?.id;
        if (!listId && addNew && m.ingredients.some((g) => !g.have)) listId = get().addList(WEEKLY_SHOP);
        applyShopping(shoppingChanges(m, get().items, listId ?? '', { only, addNew: addNew && Boolean(listId) }));
        if (addNew && listId && m.sentToListId !== listId) put('meals', stamp({ ...m, sentToListId: listId }));
      };
      const meName = () => get().members.find((m) => m.id === get().meId)?.name ?? 'Someone';

      return {
        ...sampleData(),
        mode: 'demo',
        familyId: null,
        familyName: 'Our family',
        meId: DEMO_ME,
        deviceId: DEMO_DEVICE,
        settings: DEFAULT_SETTINGS,
        outbox: [],
        sync: { state: 'idle', lastSyncedAt: null, message: null },

        put,
        remove: (kind, id) =>
          set((s) => ({
            [kind]: (s[kind] as { id: string }[]).filter((r) => r.id !== id),
            outbox: s.mode === 'live' ? [...s.outbox, { kind, id, data: null }] : s.outbox,
          }) as Partial<State>),
        applyRemote: (kind, id, data) =>
          set((s) => {
            const list = s[kind] as RecordOf<Kind>[];
            const current = list.find((r) => r.id === id);
            // Ignore an echo of an older version than the one we hold.
            if (data && current && current.updatedAt > data.updatedAt) return {};
            const without = list.filter((r) => r.id !== id);
            return { [kind]: data ? [...without, data] : without } as Partial<State>;
          }),
        replaceAll: (data) => set(() => ({ ...data })),
        setSync: (patch) => set((s) => ({ sync: { ...s.sync, ...patch } })),
        shiftOutbox: (count) => set((s) => ({ outbox: s.outbox.slice(count) })),
        enterDemo: () =>
          set(() => ({ ...sampleData(), mode: 'demo', familyId: null, familyName: 'Our family', meId: DEMO_ME, deviceId: DEMO_DEVICE, outbox: [] })),
        enterLive: (familyId, familyName, meId) =>
          set((s) =>
            s.familyId === familyId
              ? { mode: 'live', familyName, meId }
              : { ...emptyData(), mode: 'live', familyId, familyName, meId, deviceId: null, outbox: [] },
          ),
        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
        setDeviceId: (id) => set(() => ({ deviceId: id })),

        saveEvent: (e) => {
          const isNew = !get().events.some((x) => x.id === e.id);
          put('events', { ...e, updatedBy: get().meId, updatedAt: nowIso() });
          if (isNew) {
            notify({
              memberIds: e.alertMemberIds.filter((id) => id !== get().meId),
              title: 'New event',
              body: `${meName()} added “${e.title}”`,
              feature: 'calendar',
            });
          }
        },

        addList: (title) => {
          const id = newId();
          const now = nowIso();
          put('lists', { id, title: title.trim(), createdBy: get().meId, createdAt: now, updatedAt: now });
          return id;
        },
        renameList: (id, title) => {
          const l = get().lists.find((x) => x.id === id);
          if (l) put('lists', stamp({ ...l, title: title.trim() }));
        },
        addItem: (listId, name, qty, message, tags) => {
          const now = nowIso();
          const item: ListItem = {
            id: newId(), listId, name: name.trim(), qty: qty.trim(), message: message.trim(),
            addedBy: get().meId, tags, done: false, createdAt: now, updatedAt: now,
          };
          put('items', item);
          const list = get().lists.find((l) => l.id === listId);
          notify({
            memberIds: tags.filter((id) => id !== get().meId),
            title: `${meName()} tagged you`,
            body: `${item.name}${item.message ? ` – “${item.message}”` : ''} (${list?.title || 'shopping list'})`,
            feature: 'lists',
          });
        },
        toggleItem: (id) => {
          const it = get().items.find((x) => x.id === id);
          if (it) put('items', stamp({ ...it, done: !it.done }));
        },

        saveMeal: (m) => {
          put('meals', { ...m, updatedAt: nowIso() });
          shopFor(m.id);
        },
        clearMeal: (mealId) => {
          const m = get().meals.find((x) => x.id === mealId);
          if (!m) return;
          applyShopping(shoppingChanges(m, get().items, '', { gone: true }));
          get().remove('meals', mealId);
        },
        toggleIngredient: (mealId, name) => {
          const m = get().meals.find((x) => x.id === mealId);
          if (!m) return;
          put('meals', stamp({ ...m, ingredients: m.ingredients.map((g) => (g.name === name ? { ...g, have: !g.have } : g)) }));
          shopFor(mealId, name);
        },
        removeItem: (id) => {
          const it = get().items.find((x) => x.id === id);
          if (!it) return;
          // Taking a meal's ingredient off the list means "we've got that".
          for (const part of it.done ? [] : it.forMeals ?? []) {
            const m = get().meals.find((x) => x.id === part.mealId);
            if (!m) continue;
            const key = sameItemKey(it.name);
            put('meals', stamp({ ...m, ingredients: m.ingredients.map((g) => (sameItemKey(g.name) === key ? { ...g, have: true } : g)) }));
          }
          get().remove('items', id);
        },

        saveJob: (j) => put('jobs', { ...j, updatedAt: nowIso() }),
        tickJob: (id) => {
          const j = get().jobs.find((x) => x.id === id);
          if (!j) return;
          const doer = get().members.find((m) => m.id === j.memberId);
          if (j.status !== 'todo') {
            put('jobs', stamp({ ...j, status: 'todo' }));
            return;
          }
          // A child ticking their own job waits for a parent to check it.
          const me = get().members.find((m) => m.id === get().meId);
          const needsCheck = doer?.role === 'member' && me?.role !== 'parent';
          if (!needsCheck) {
            get().approveJob(id);
            return;
          }
          put('jobs', stamp({ ...j, status: 'waiting' }));
          notify({
            memberIds: get().members.filter((m) => m.role === 'parent').map((m) => m.id),
            title: 'Job done – please check',
            body: `${doer?.name ?? 'Someone'} finished “${j.title}”`,
            feature: 'jobs',
          });
        },
        approveJob: (id) => {
          const j = get().jobs.find((x) => x.id === id);
          if (!j) return;
          put('jobs', stamp({ ...j, status: 'done' }));
          // Repeating jobs come back on their next due date.
          if (j.repeat !== 'once') {
            const next = addDays(j.due < todayKey() ? todayKey() : j.due, j.repeat === 'daily' ? 1 : 7);
            const already = get().jobs.some((x) => x.title === j.title && x.memberId === j.memberId && x.due === next);
            if (!already) put('jobs', { ...j, id: newId(), due: next, status: 'todo', updatedAt: nowIso() });
          }
          if (j.memberId !== get().meId) {
            notify({ memberIds: [j.memberId], title: 'Job approved', body: `“${j.title}”${j.points ? ` – ${j.points} pts` : ''}`, feature: 'jobs' });
          }
        },

        checkIn: (kind, place) => {
          const now = nowIso();
          put('checkins', { id: newId(), memberId: get().meId, kind, place, at: now, updatedAt: now });
          const text =
            kind === 'pickup' ? `asks to be picked up from ${place}` : kind === 'onway' ? `is on the way to ${place}` : `arrived at ${place}`;
          notify({
            memberIds: get().members.map((m) => m.id).filter((id) => id !== get().meId),
            title: kind === 'pickup' ? 'Pick-up request' : 'Check-in',
            body: `${meName()} ${text}`,
            feature: 'checkins',
          });
        },
      };
    },
    {
      name: 'family-hub',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Sync status is worked out fresh on each launch.
      partialize: ({ sync: _sync, ...rest }) => rest,
    },
  ),
);

/** Finished jobs earn points; this sums the current week's for one person. */
export function weeklyPoints(jobs: Job[], memberId: string, weekDays: string[]): number {
  const days = new Set(weekDays);
  return jobs.filter((j) => j.memberId === memberId && j.status === 'done' && days.has(j.due)).reduce((a, j) => a + j.points, 0);
}
