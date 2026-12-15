import { useMemo } from 'react';
import { useStore } from './store';
import type { Member } from './types';

/** Members looked up by id. */
export function useMemberMap(): Record<string, Member> {
  const members = useStore((s) => s.members);
  return useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);
}

/** Family members, parents first, then by name. */
export function useMembers(): Member[] {
  const members = useStore((s) => s.members);
  return useMemo(
    () => [...members].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'parent' ? -1 : 1)),
    [members],
  );
}

export function useMe(): Member | undefined {
  const meId = useStore((s) => s.meId);
  const map = useMemberMap();
  return map[meId];
}
