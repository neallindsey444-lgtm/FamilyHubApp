# Project status (29 December 2026)

The app is now called **Kinly** (Android ID `app.kinly.family`). Goal: a private Google Play listing for the family, then iPhones.
Follow **SETUP.md** for the accounts.


## Done
- Expo app with all screens: Today, Calendar, Lists, Meals, Jobs, Check-in, Sync, Family and settings.
- Supabase backend (`supabase/`): database tables, security rules (tested), invite codes and a push notification function.
- Demo mode works without any accounts.
- Design mock-ups: `design/` (the screen designs from the design canvas).
- Web test version (demo only), published as a private Claude artifact:
  https://claude.ai/artifact/DUzNs7GnTqqZza8Qdk3LiZ
  Rebuild it with `scripts/build-web-preview.sh`.

## Android app
- Every push to `claude/family-hub-app` builds an installable Android app on GitHub Actions
  (`.github/workflows/android.yml`). It can also be started by hand from the Actions tab.
- Download: https://github.com/neallindsey444-lgtm/FamilyHubApp/releases/tag/android-latest
- It connects to the family's Supabase project.

## Play Store readiness
- New icon, splash screen and tagline; Play listing images in `store/`.
- In-app account deletion (`supabase/migrations/20261229000000_delete_account.sql`, tested) and `PRIVACY.md`.
- `eas.json` build profiles; `app.config.js` adds Firebase's google-services.json when it's present.

## Live map
- `src/data/liveLocation.ts`, `src/app/map.tsx`, `src/components/FamilyMap.tsx` and `supabase/migrations/20261229120000_live_location.sql` (rules tested).
- Each person turns sharing on for themselves; latest position only, no history. Set up for Android and iPhone.
- Uses MapLibre and OpenFreeMap (free, no key). The map isn't available in Expo Go, so test with the Android install file.
- Still to check once Supabase is connected: sharing between two real phones with the app closed. iPhone needs the Apple membership to test.

## Supabase (29 December 2026)
- Project `uekkwemmndzouegjizsx` (London). All migrations are applied and tested there, and the `notify` function is deployed (with JWT checking off at the gateway; the function checks the caller itself).
- Limited to one family: once it exists, others can only join by invite.
- Sign-in codes go out through Gmail SMTP. The installed app connects using `.env.production` (public values only); GitHub's virtual phone check stays in demo mode.

## Expo (29 December 2026)
- Project https://expo.dev/accounts/neallindsey444/projects/kinly is created and linked in `app.json`.
- Firebase is connected (`google-services.json`, public by design). Still needed: the FCM V1 service account key uploaded to Expo (SETUP.md step 3), then the Play Store build.

## Next steps when restarting
1. Create a free Supabase project, run the SQL in `supabase/migrations/`, and put its URL and anon key in `.env` (see README).
2. Set repository variables EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then rebuild the Android app.
3. Optional: Apple Developer Program (about £79 a year) for iPhones through TestFlight or the App Store.
4. Optional: Google Play account (about £20, paid once) to publish on the Play Store.

Never commit the Supabase service_role key or any passwords.
