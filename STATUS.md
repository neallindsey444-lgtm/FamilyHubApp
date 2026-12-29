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
- It runs in demo mode until the Supabase repository variables are set (see the workflow file).

## Play Store readiness
- New icon, splash screen and tagline; Play listing images in `store/`.
- In-app account deletion (`supabase/migrations/20261229000000_delete_account.sql`, tested) and `PRIVACY.md`.
- `eas.json` build profiles; `app.config.js` adds Firebase's google-services.json when it's present.

## Next steps when restarting
1. Create a free Supabase project, run the SQL in `supabase/migrations/`, and put its URL and anon key in `.env` (see README).
2. Set repository variables EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then rebuild the Android app.
3. Optional: Apple Developer Program (about £79 a year) for iPhones through TestFlight or the App Store.
4. Optional: Google Play account (about £20, paid once) to publish on the Play Store.

Never commit the Supabase service_role key or any passwords.
