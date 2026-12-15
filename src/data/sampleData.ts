// Demo data shown before Supabase is connected. Dates are worked out from
// today, so the demo always shows the current week.
import { addDays, todayKey, weekStart } from '../lib/dates';
import { nowIso } from '../lib/id';
import type { Collections } from './types';

export const DEMO_ME = 'm-me';
export const DEMO_DEVICE = 'd1';

export function sampleData(): Collections {
  const t = todayKey();
  const mon = weekStart(t);
  const day = (n: number) => addDays(mon, n);
  const now = nowIso();
  const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

  return {
    members: [
      { id: DEMO_ME, name: 'Me', initial: 'Me', color: '#B4421F', tint: '#FDE6DE', role: 'parent', updatedAt: now },
      { id: 'm-dad', name: 'Dad', initial: 'D', color: '#1F55B0', tint: '#E1ECFD', role: 'parent', updatedAt: now },
      { id: 'm-ella', name: 'Ella', initial: 'E', color: '#5B32C9', tint: '#EDE7FE', role: 'member', updatedAt: now },
      { id: 'm-grace', name: 'Grace', initial: 'G', color: '#0B6B47', tint: '#DDF5EA', role: 'member', updatedAt: now },
    ],
    events: [
      { id: 'e1', title: 'Netball practice', memberId: 'm-ella', date: t, start: '15:45', end: '16:45', place: 'School sports hall', note: '', repeatWeekly: true, alertMemberIds: [DEMO_ME], leadMinutes: 30, updatedBy: DEMO_ME, updatedAt: now },
      { id: 'e2', title: 'Swimming lesson', memberId: 'm-grace', date: t, start: '18:30', end: '19:15', place: 'Leisure centre, pool 2', note: 'Goggles are in the blue bag. Dad picks up tonight.', repeatWeekly: true, alertMemberIds: [DEMO_ME, 'm-dad', 'm-grace'], leadMinutes: 30, updatedBy: DEMO_ME, updatedAt: now },
      { id: 'e3', title: 'Food Tech: bring ingredients', memberId: 'm-ella', date: addDays(t, 2), start: '09:00', end: '10:30', place: 'School', note: 'See the School ingredients list.', repeatWeekly: false, alertMemberIds: [DEMO_ME, 'm-ella'], leadMinutes: 720, updatedBy: 'm-ella', updatedAt: now },
      { id: 'e4', title: 'Dentist', memberId: 'm-dad', date: addDays(t, 3), start: '09:10', end: '09:40', place: 'High St Dental', note: '', repeatWeekly: false, alertMemberIds: ['m-dad'], leadMinutes: 1440, updatedBy: 'm-dad', updatedAt: now },
      { id: 'e5', title: 'School carol concert', memberId: null, date: addDays(t, 3), start: '14:00', end: '15:30', place: 'School hall', note: '', repeatWeekly: false, alertMemberIds: [DEMO_ME, 'm-dad', 'm-ella', 'm-grace'], leadMinutes: 120, updatedBy: DEMO_ME, updatedAt: now },
      { id: 'e6', title: 'Grandma’s birthday lunch', memberId: null, date: addDays(t, 5), start: '13:00', end: '17:00', place: 'Grandma’s house', note: 'Bring the card!', repeatWeekly: false, alertMemberIds: [DEMO_ME, 'm-dad', 'm-ella', 'm-grace'], leadMinutes: 1440, updatedBy: DEMO_ME, updatedAt: now },
    ],
    lists: [
      { id: 'l-school', title: 'School ingredients', createdBy: 'm-ella', createdAt: ago(600), updatedAt: now },
      { id: 'l-weekly', title: 'Weekly shop', createdBy: DEMO_ME, createdAt: ago(3000), updatedAt: now },
      { id: 'l-misc', title: '', createdBy: 'm-dad', createdAt: ago(1500), updatedAt: now },
    ],
    items: [
      { id: 'i1', listId: 'l-school', name: 'Self-raising flour', qty: '200 g', message: 'Need 200g self-raising flour & 2 eggs for Food Tech please!', addedBy: 'm-ella', tags: [DEMO_ME], done: false, createdAt: ago(300), updatedAt: now },
      { id: 'i2', listId: 'l-school', name: 'Eggs', qty: '2', message: '', addedBy: 'm-ella', tags: [DEMO_ME], done: true, createdAt: ago(299), updatedAt: now },
      { id: 'i3', listId: 'l-school', name: 'Mature cheddar', qty: '100 g', message: 'Cheese straws on Friday – can Dad get it?', addedBy: 'm-grace', tags: ['m-dad'], done: false, createdAt: ago(200), updatedAt: now },
      { id: 'i4', listId: 'l-school', name: 'Puff pastry', qty: '1 roll', message: '', addedBy: 'm-grace', tags: [], done: false, createdAt: ago(199), updatedAt: now },
      { id: 'i5', listId: 'l-weekly', name: 'Milk', qty: '4 pints', message: '', addedBy: DEMO_ME, tags: [], done: false, createdAt: ago(900), updatedAt: now },
      { id: 'i6', listId: 'l-weekly', name: 'Bread', qty: '', message: '', addedBy: 'm-dad', tags: [], done: true, createdAt: ago(890), updatedAt: now },
      { id: 'i7', listId: 'l-weekly', name: 'Bananas', qty: '6', message: '', addedBy: 'm-grace', tags: [], done: false, createdAt: ago(10), updatedAt: now },
      { id: 'i8', listId: 'l-misc', name: 'AA batteries', qty: '', message: '', addedBy: 'm-dad', tags: [], done: false, createdAt: ago(1500), updatedAt: now },
      { id: 'i9', listId: 'l-misc', name: 'Wrapping paper', qty: '', message: '', addedBy: 'm-dad', tags: [], done: false, createdAt: ago(1499), updatedAt: now },
    ],
    meals: [
      { id: 'meal1', date: day(0), title: 'Fish pie', cookId: DEMO_ME, serves: 4, ingredients: [{ name: 'White fish', have: false }, { name: 'Potatoes', have: true }, { name: 'Milk', have: true }, { name: 'Peas', have: true }], sentToListId: null, updatedAt: now },
      { id: 'meal2', date: day(1), title: 'Spaghetti bolognese', cookId: 'm-dad', serves: 4, ingredients: [{ name: 'Beef mince', have: false }, { name: 'Spaghetti', have: false }, { name: 'Chopped tomatoes', have: false }, { name: 'Onion', have: true }, { name: 'Olive oil', have: true }], sentToListId: null, updatedAt: now },
      { id: 'meal3', date: day(2), title: 'Chicken stir-fry', cookId: DEMO_ME, serves: 4, ingredients: [{ name: 'Chicken thighs', have: false }, { name: 'Noodles', have: false }, { name: 'Peppers', have: false }, { name: 'Soy sauce', have: true }], sentToListId: null, updatedAt: now },
      { id: 'meal4', date: day(3), title: 'Cheese & leek tart', cookId: 'm-ella', serves: 4, ingredients: [{ name: 'Puff pastry', have: false }, { name: 'Leeks', have: false }, { name: 'Mature cheddar', have: false }, { name: 'Eggs', have: true }], sentToListId: null, updatedAt: now },
      { id: 'meal5', date: day(4), title: 'Homemade pizza', cookId: 'm-grace', serves: 4, ingredients: [{ name: 'Pizza bases', have: false }, { name: 'Mozzarella', have: false }, { name: 'Passata', have: false }, { name: 'Ham', have: false }], sentToListId: null, updatedAt: now },
      { id: 'meal6', date: day(5), title: 'Chilli con carne', cookId: 'm-dad', serves: 4, ingredients: [{ name: 'Beef mince', have: false }, { name: 'Kidney beans', have: false }, { name: 'Rice', have: true }, { name: 'Onion', have: true }], sentToListId: null, updatedAt: now },
      { id: 'meal7', date: day(6), title: 'Roast chicken', cookId: DEMO_ME, serves: 4, ingredients: [{ name: 'Whole chicken', have: false }, { name: 'Potatoes', have: true }, { name: 'Carrots', have: false }, { name: 'Gravy granules', have: true }], sentToListId: null, updatedAt: now },
    ],
    jobs: [
      { id: 'j1', title: 'Empty the dishwasher', memberId: 'm-ella', due: t, repeat: 'daily', points: 10, status: 'todo', updatedAt: now },
      { id: 'j2', title: 'Feed the cat', memberId: 'm-grace', due: t, repeat: 'daily', points: 5, status: 'waiting', updatedAt: now },
      { id: 'j3', title: 'Put the bins out', memberId: 'm-dad', due: t, repeat: 'weekly', points: 0, status: 'todo', updatedAt: now },
      { id: 'j4', title: 'Tidy bedroom', memberId: 'm-grace', due: day(5), repeat: 'weekly', points: 20, status: 'todo', updatedAt: now },
      { id: 'j5', title: 'Book the boiler service', memberId: DEMO_ME, due: addDays(t, 3), repeat: 'once', points: 0, status: 'todo', updatedAt: now },
      { id: 'j6', title: 'Hoover the stairs', memberId: 'm-ella', due: day(6), repeat: 'weekly', points: 15, status: 'done', updatedAt: now },
    ],
    checkins: [
      { id: 'c1', memberId: 'm-grace', kind: 'arrived', place: 'Home', at: ago(95), updatedAt: now },
      { id: 'c2', memberId: 'm-ella', kind: 'arrived', place: 'School', at: ago(40), updatedAt: now },
      { id: 'c3', memberId: 'm-dad', kind: 'onway', place: 'Home', at: ago(8), updatedAt: now },
    ],
    devices: [
      { id: 'd1', memberId: DEMO_ME, name: 'This phone', pushToken: null, muted: [], lastSeen: now, updatedAt: now },
      { id: 'd2', memberId: 'm-dad', name: 'Dad’s phone', pushToken: null, muted: [], lastSeen: ago(5), updatedAt: now },
      { id: 'd3', memberId: 'm-ella', name: 'Ella’s phone', pushToken: null, muted: [], lastSeen: ago(60), updatedAt: now },
    ],
  };
}

export function emptyData(): Collections {
  return { members: [], events: [], lists: [], items: [], meals: [], jobs: [], checkins: [], devices: [] };
}
