// Keeps this phone and the family's Supabase data in step.
//
//  • Changes made here wait in the store's outbox and are sent as soon as
//    there is a connection (so the app keeps working offline).
//  • Changes made on other phones arrive instantly through Supabase Realtime.
//  • On launch and whenever the app comes back to the foreground, the whole
//    family's data is fetched again to catch anything missed.
//
// Each record is one row in the `records` table: (id, family_id, kind, data).
// If two people edit the same thing, the most recent edit wins.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { supabase } from '../lib/supabase';
import { nowIso } from '../lib/id';
import { emptyData } from './sampleData';
import { setNoticeSender, useStore, type OutboxOp } from './store';
import { KINDS, type Collections, type Kind, type RecordOf } from './types';

interface Row {
  id: string;
  kind: Kind;
  data: RecordOf<Kind>;
  deleted: boolean;
}

let channel: RealtimeChannel | null = null;
let flushing = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setInterval> | null = null;
let stopFns: (() => void)[] = [];

const store = () => useStore.getState();

/** No connection (as opposed to the server saying no). */
function isNetworkError(e: { message?: string; code?: string }): boolean {
  if (e.code) return false; // Postgres and API errors carry a code.
  return /fetch|network|timeout|offline/i.test(e.message ?? '') || !e.message;
}

function isKind(k: string): k is Kind {
  return (KINDS as string[]).includes(k);
}

/** Fetches every record for the family and lays unsent local changes on top. */
export async function pullAll(): Promise<void> {
  const { familyId } = store();
  if (!supabase || !familyId) return;
  store().setSync({ state: 'syncing' });
  const rows: Row[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('records')
      .select('id, kind, data, deleted')
      .eq('family_id', familyId)
      .range(from, from + PAGE - 1);
    if (error) {
      store().setSync({ state: 'offline', message: error.message });
      return;
    }
    rows.push(...(data as Row[]));
    if (!data || data.length < PAGE) break;
  }
  const next = emptyData();
  for (const r of rows) {
    if (r.deleted || !isKind(r.kind)) continue;
    (next[r.kind] as RecordOf<Kind>[]).push(r.data);
  }
  const pending = store().outbox;
  store().replaceAll(next as Collections);
  for (const op of pending) store().applyRemote(op.kind, op.id, op.data);
  store().setSync({ state: 'idle', lastSyncedAt: nowIso(), message: null });
}

/** Sends queued local changes. Safe to call often. */
export async function flush(): Promise<void> {
  const { familyId, outbox } = store();
  if (!supabase || !familyId || flushing || outbox.length === 0) return;
  flushing = true;
  const batch = outbox.slice(0, 200);
  // Only the latest change to each record needs sending.
  const latest = new Map<string, OutboxOp>();
  for (const op of batch) latest.set(op.id, op);
  const rows = [...latest.values()].map((op) => ({
    id: op.id,
    family_id: familyId,
    kind: op.kind,
    data: op.data ?? {},
    deleted: op.data === null,
  }));
  store().setSync({ state: 'syncing' });
  const { error } = await supabase.from('records').upsert(rows, { onConflict: 'id' });
  if (error && isNetworkError(error)) {
    flushing = false;
    store().setSync({ state: 'offline', message: error.message });
    return;
  }
  let rejected = 0;
  if (error) {
    // The server refused something (e.g. a child approving their own job).
    // Send the rest one by one, drop what's refused, then reload the truth.
    for (const row of rows) {
      const res = await supabase.from('records').upsert(row, { onConflict: 'id' });
      if (res.error && isNetworkError(res.error)) {
        flushing = false;
        store().setSync({ state: 'offline', message: res.error.message });
        return;
      }
      if (res.error) rejected++;
    }
  }
  flushing = false;
  store().shiftOutbox(batch.length);
  if (rejected) {
    await pullAll();
    store().setSync({ message: `${rejected} change${rejected === 1 ? ' wasn’t' : 's weren’t'} allowed, so ${rejected === 1 ? 'it was' : 'they were'} undone.` });
    if (store().outbox.length) scheduleFlush(0);
    return;
  }
  store().setSync({ state: 'idle', lastSyncedAt: nowIso(), message: null });
  if (store().outbox.length) scheduleFlush(0);
}

function scheduleFlush(delay = 300) {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flush();
  }, delay);
}

function subscribe(familyId: string) {
  if (!supabase) return;
  channel = supabase
    .channel(`family:${familyId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'records', filter: `family_id=eq.${familyId}` },
      (payload) => {
        const row = payload.new as Partial<Row> | undefined;
        if (!row?.id || !row.kind || !isKind(row.kind)) return;
        store().applyRemote(row.kind, row.id, row.deleted ? null : (row.data as RecordOf<Kind>));
        store().setSync({ lastSyncedAt: nowIso() });
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') store().setSync({ state: 'idle', message: null });
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') store().setSync({ state: 'offline' });
    });
}

/** Starts syncing the current family. Returns a function that stops it. */
export function startSync(): () => void {
  stopSync();
  const { familyId, mode } = store();
  if (!supabase || mode !== 'live' || !familyId) return () => {};

  setNoticeSender((n) => {
    supabase?.functions.invoke('notify', { body: n }).catch(() => {
      // Push is best effort; the change itself has already synced.
    });
  });

  pullAll().then(flush);
  subscribe(familyId);

  const unsubStore = useStore.subscribe((s, prev) => {
    if (s.outbox.length > prev.outbox.length) scheduleFlush();
  });
  const appState = AppState.addEventListener('change', (st) => {
    if (st === 'active') pullAll().then(flush);
  });
  retryTimer = setInterval(() => {
    if (store().outbox.length) flush();
  }, 30000);

  stopFns = [unsubStore, () => appState.remove()];
  return stopSync;
}

export function stopSync() {
  stopFns.forEach((f) => f());
  stopFns = [];
  if (retryTimer) clearInterval(retryTimer);
  retryTimer = null;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
  if (channel && supabase) supabase.removeChannel(channel);
  channel = null;
  setNoticeSender(null);
}

/** "Sync now" on the Sync screen. */
export async function syncNow() {
  if (!supabase || store().mode !== 'live') {
    store().setSync({ state: 'idle', lastSyncedAt: nowIso() });
    return;
  }
  await flush();
  await pullAll();
}
