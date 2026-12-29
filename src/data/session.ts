// Who is signed in, and which family they belong to.
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearLiveLocation, stopSharingForSignOut } from './liveLocation';
import { useStore } from './store';

export type AuthStatus = 'loading' | 'demo' | 'signedOut' | 'needsFamily' | 'ready';

interface SessionState {
  status: AuthStatus;
  session: Session | null;
  error: string | null;
}

export const useSession = create<SessionState>(() => ({
  status: 'loading',
  session: null,
  error: null,
}));

const set = (patch: Partial<SessionState>) => useSession.setState(patch);

/** Looks up the signed-in person's family and switches the store to it. */
async function loadMembership(session: Session) {
  if (!supabase) return;
  const { data, error } = await supabase
    .from('family_members')
    .select('family_id, member_id, families(name)')
    .eq('user_id', session.user.id)
    .limit(1)
    .maybeSingle();
  if (error) {
    // Offline at launch: keep using the family this phone already knows.
    const s = useStore.getState();
    if (s.mode === 'live' && s.familyId) {
      set({ status: 'ready', error: null });
      return;
    }
    set({ status: 'needsFamily', error: error.message });
    return;
  }
  if (!data) {
    set({ status: 'needsFamily', error: null });
    return;
  }
  const fam = data.families as unknown as { name: string } | { name: string }[] | null;
  const name = (Array.isArray(fam) ? fam[0]?.name : fam?.name) ?? 'Our family';
  useStore.getState().enterLive(data.family_id, name, data.member_id);
  set({ status: 'ready', error: null });
}

let started = false;

/** Call once at app start, after the store has loaded from storage. */
export function startSession() {
  if (started) return;
  started = true;
  if (!isSupabaseConfigured || !supabase) {
    if (useStore.getState().mode !== 'demo') useStore.getState().enterDemo();
    set({ status: 'demo' });
    return;
  }
  supabase.auth.getSession().then(({ data }) => {
    set({ session: data.session });
    if (data.session) loadMembership(data.session);
    else set({ status: 'signedOut' });
  });
  supabase.auth.onAuthStateChange((event, session) => {
    set({ session });
    if (event === 'SIGNED_OUT' || !session) {
      if (event === 'SIGNED_OUT') clearLiveLocation().catch(() => {});
      set({ status: 'signedOut' });
    } else if (event === 'SIGNED_IN') {
      loadMembership(session);
    }
  });
}

export async function sendCode(email: string): Promise<string | null> {
  if (!supabase) return 'Sign-in is not set up yet.';
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() });
  return error ? error.message : null;
}

export async function verifyCode(email: string, code: string): Promise<string | null> {
  if (!supabase) return 'Sign-in is not set up yet.';
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
  return error ? error.message : null;
}

export async function createFamily(familyName: string, myName: string, color: string, tint: string): Promise<string | null> {
  if (!supabase) return 'Not connected.';
  const { error } = await supabase.rpc('create_family', {
    family_name: familyName.trim(), my_name: myName.trim(), my_color: color, my_tint: tint,
  });
  if (error) return error.message;
  const session = useSession.getState().session;
  if (session) await loadMembership(session);
  return null;
}

export async function joinFamily(code: string, myName: string, color: string, tint: string): Promise<string | null> {
  if (!supabase) return 'Not connected.';
  const { error } = await supabase.rpc('join_family', {
    invite_code: code.trim().toUpperCase(), my_name: myName.trim(), my_color: color, my_tint: tint,
  });
  if (error) return error.message;
  const session = useSession.getState().session;
  if (session) await loadMembership(session);
  return null;
}

/** Parents only: a one-time code (valid 7 days) that lets someone join. */
export async function createInvite(role: 'parent' | 'member'): Promise<{ code?: string; error?: string }> {
  if (!supabase) return { error: 'Invites need the app to be connected to Supabase.' };
  const { data, error } = await supabase.rpc('create_invite', { invite_role: role });
  if (error) return { error: error.message };
  return { code: data as string };
}

/** Deletes this person's account for good (see supabase/migrations/…_delete_account.sql). */
export async function deleteAccount(): Promise<string | null> {
  if (!supabase) return null;
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return 'Couldn’t delete your account. Check your connection and try again.';
  await signOut();
  return null;
}

export async function signOut() {
  if (!supabase) return;
  await stopSharingForSignOut().catch(() => {});
  await supabase.auth.signOut();
  // Don't leave the family's data on a phone nobody is signed in to.
  useStore.getState().enterDemo();
  set({ status: 'signedOut' });
}
