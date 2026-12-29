# Kinly: your family, perfectly in sync

A private app for the whole family: a shared calendar with alerts, shopping lists with messages and @tags, a meal planner that fills the shopping list, jobs to do, check-ins, and live sync between everyone's phones. Each person picks their own colour, accent, light/dark mode and text size.

Built with [Expo](https://expo.dev) (React Native), so it runs on iPhone and Android, with [Supabase](https://supabase.com) for accounts, the database and live sync.

## What's in it

| Screen | What it does |
| --- | --- |
| **Today** | Next event, anything you've been tagged in, jobs waiting for a check, pick-up requests, what's coming up and your lists |
| **Calendar** | Week view, filter by person, add or edit events, choose who gets an alert and how long before |
| **Lists** | Shopping lists with optional titles; items can have a quantity, a message (links can be tapped) and tags for family members |
| **More → Meal planner** | Plan the week's dinners, who's cooking and for how many. Kinly fills in the ingredients for common meals (and remembers your own), scales the amounts, keeps a recipe link if you add one, and keeps the Weekly shop list in step by itself |
| **More → Jobs to do** | Jobs with due dates, repeats and points; a child's tick waits for a parent to approve it |
| **More → Check-in** | "I've arrived", "On my way" and "Please pick me up", sent to the family. Nothing is shared until you tap, and location is never tracked |
| **More → Sync & devices** | Sync status, which alerts this phone gets, and the family's signed-in devices |
| **More → Family & theme** | Members and roles, invite codes, your name and colour, your theme |

## Try it now (demo mode)

Until Supabase is connected, the app runs in **demo mode** with a sample family. Everything works, but data stays on that one phone.

You need a computer with [Node.js](https://nodejs.org) (version 20 or newer) and, on your phone, the free **Expo Go** app from the App Store or Google Play.

```bash
npm install
npx expo start
```

A QR code appears. On an iPhone, scan it with the Camera app; on Android, scan it from inside Expo Go. Your phone and computer need to be on the same Wi-Fi. (If they aren't, run `npx expo start --tunnel`.)

Expo Go must support the same Expo SDK as the project (SDK 58). If Expo Go says the project is incompatible, update Expo Go.

> The Live map uses a map component that Expo Go doesn’t include. Use the Android install file (see STATUS.md) to try the full app.

## Connect your family (Supabase)

1. **Create a project** at [supabase.com](https://supabase.com) (the free plan is plenty). Choose a region near you and a strong database password.
2. **Create the database.** In the Supabase dashboard open **SQL Editor → New query**, then paste and **Run** each file in [`supabase/migrations`](supabase/migrations), in date order.
3. **Make sign-in emails send a code.** The app signs people in with a 6-digit code instead of a password. In **Authentication → Emails → Magic Link**, change the message body so it includes the code, for example:
   ```html
   <h2>Your Kinly code</h2>
   <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
   ```
   Supabase's built-in email sender only allows a few emails an hour. That's fine to start with; for the whole family day to day, add your own SMTP sender under **Authentication → Emails → SMTP settings**.
4. **Tell the app where your project is.** Copy `.env.example` to `.env`, then fill in the two values from **Project Settings → API** (the Project URL and the `anon` `public` key):
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
   The anon key is designed to be in the app. What each person can see is decided by the database's security rules, not by keeping the key secret. **Never** put the `service_role` key in the app.
5. Restart `npx expo start`. The app now asks you to sign in.
6. **Start your family.** Sign in, choose **Start a family**, and enter your name. You're the first parent.
7. **Invite everyone.** Go to **More → Family & theme → Create invite code**, choose *Child / member* or *Parent*, and share the code. Each person signs in on their own phone, chooses **Join a family** and enters it. Codes work once and expire after 7 days.

### Push notifications (optional, later)

- **Event reminders** are scheduled on each phone from the synced calendar, so they work straight away, even in Expo Go and when offline.
- **Instant alerts** (being tagged on a list, a pick-up request, a job to approve) are push notifications sent by the `notify` function in `supabase/functions/notify`. To turn them on:
  1. Deploy the function: `npx supabase login`, then `npx supabase functions deploy notify --project-ref <your-project-ref>`.
  2. Push needs a proper build of the app rather than Expo Go (Expo Go can't receive push on Android). Create a free Expo account, run `npx eas-cli@latest init` to link the project (this adds a project ID to `app.json`), then make a build with `npx eas-cli@latest build`.
  3. Putting the app on iPhones outside Expo Go needs an Apple Developer account ($99/year). Android builds can be installed directly.

## How it keeps everyone in sync

- Every change is saved on the phone first, so the app works offline. It's then sent to Supabase as soon as there's a connection.
- Other phones get the change within a second or so through Supabase Realtime. When the app reopens, it also reloads everything to catch anything missed.
- If two people change the same thing, the most recent change wins.

## Security

- Everyone signs in. There are no shared passwords and no public data.
- Database rules (row-level security) mean a person can only ever see or change their own family's data. The app can't get around this.
- People join only with a parent's one-time invite code.
- Roles are enforced by the database: only parents can invite people, change other people's details, or approve jobs. A child can't make themselves a parent.
- Parents can see the family's devices and remove a lost one from the device list, so it stops getting the family's alerts. To lock a lost phone out of the family's data as well, sign out on it if you can; otherwise delete that person under **Authentication → Users** in the Supabase dashboard and invite them again.
- Data is encrypted in transit (HTTPS) and at rest by Supabase. Signing out clears the family's data from that phone.

These rules were tested against a local Postgres database: outsiders see nothing, invite codes can't be reused, and children can't approve their own jobs or change other people's details.

## Not built yet

- Sign in with Apple or Google, and passkeys / Face ID unlock
- Automatic check-in when someone arrives at a saved place (needs background location; left out for privacy until the family decides they want it)
- Pocket money linked to job points, importing school term dates, a shared photo board

## For developers

```bash
npm run typecheck      # TypeScript
npx expo export -p web # check that the app bundles
```

- `src/app/`: screens (Expo Router; one file per screen)
- `src/data/store.ts`: all data and actions (Zustand, saved to the phone)
- `src/data/sync.ts`: sending changes to Supabase and receiving live updates
- `src/data/session.ts`: sign-in, creating and joining a family, invites
- `src/lib/alerts.ts`: event reminders and push registration
- `src/theme/theme.ts`: colours, dark mode and text size
- `supabase/migrations/`: database tables, security rules and functions
- `supabase/functions/notify/`: push notification sender
