// Keeps every phone on the newest Kinly without anyone reinstalling it.
//
// The phone downloads a new version quietly while Kinly is open. It's used the
// next time Kinly starts, or when someone comes back to it after a while.
import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useLive } from './liveLocation';

const CHECK_EVERY = 15 * 60 * 1000;
/** Restarting sooner could lose something half-typed. */
const AWAY_LONG_ENOUGH = 10 * 60 * 1000;

let lastCheck = 0;
let ready = false;

async function download() {
  if (!Updates.isEnabled || ready || Date.now() - lastCheck < CHECK_EVERY) return;
  lastCheck = Date.now();
  const found = await Updates.checkForUpdateAsync();
  if (found.isAvailable) ready = (await Updates.fetchUpdateAsync()).isNew;
}

export function useAppUpdates() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    let leftAt = 0;
    // No signal, or the update service is down: try again next time.
    const check = () => {
      download().catch(() => {});
    };
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') leftAt = Date.now();
      if (s !== 'active') return;
      const away = leftAt ? Date.now() - leftAt : 0;
      if (ready && away > AWAY_LONG_ENOUGH && !useLive.getState().sharing) Updates.reloadAsync().catch(() => {});
      else check();
    });
    return () => sub.remove();
  }, []);
}

/** "Version 1.0.0 · updated 30 Dec 2026", so it's easy to tell whether a phone is up to date. */
export function versionText(version: string): string {
  const at = Updates.isEnabled ? Updates.createdAt : null;
  if (!at) return `Kinly ${version}`;
  const when = `${at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${at.toTimeString().slice(0, 5)}`;
  return `Kinly ${version} · updated ${when}`;
}
