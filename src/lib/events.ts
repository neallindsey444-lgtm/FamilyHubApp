import type { FamilyEvent } from '../data/types';
import { fromKey } from './dates';

/** Does the event happen on `day`? Weekly events repeat on the same weekday. */
export function occursOn(e: FamilyEvent, day: string): boolean {
  if (e.date === day) return true;
  return e.repeatWeekly && day > e.date && fromKey(day).getDay() === fromKey(e.date).getDay();
}

export const LEAD_OPTIONS = [0, 15, 30, 60, 120, 720, 1440];
