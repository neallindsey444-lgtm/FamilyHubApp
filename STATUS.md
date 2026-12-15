# Project status: paused (15 December 2026)

## Done
- Expo app with all screens: Today, Calendar, Lists, Meals, Jobs, Check-in, Sync, Family and settings.
- Supabase backend (`supabase/`): database tables, security rules (tested), invite codes and a push notification function.
- Demo mode works without any accounts.
- Design mock-ups: `design/` (the screen designs from the design canvas).
- Web test version (demo only), published as a private Claude artifact:
  https://claude.ai/artifact/DUzNs7GnTqqZza8Qdk3LiZ
  Rebuild it with `scripts/build-web-preview.sh`.

## Next steps when restarting
1. Create a free Supabase project, run the SQL in `supabase/migrations/`, and put its URL and anon key in `.env` (see README).
2. Create a free Expo account; build an Android install file with EAS (free).
3. Optional: Apple Developer Program (about £79 a year) for iPhones through TestFlight or the App Store.
4. Optional: Google Play account (about £20, paid once) to publish on the Play Store.

Never commit the Supabase service_role key or any passwords.
