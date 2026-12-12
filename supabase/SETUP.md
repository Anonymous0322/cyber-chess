# Supabase account setup

1. In Supabase, run `migrations/20261212000000_create_profiles.sql` in the SQL Editor. If the profiles table already exists but an older account shows “Profile not found” or a 403, run `migrations/20261212170000_backfill_existing_player_profiles.sql` too; it grants authenticated profile access and creates missing profile rows. Then refresh the app.
   Also run `migrations/20261212180000_create_game_rooms.sql` to create online rooms and join/start/finish functions.
2. Copy the project URL and anon/publishable key into `.env.local` using `.env.example` as a template. Never put a `service_role` key in a `NEXT_PUBLIC_` variable or in client code.
3. In **Authentication → URL Configuration**, add the local app URL and production Vercel URL to the allowed redirect URLs.
4. In **Authentication → Providers**, enable Email and Google. Google OAuth client credentials belong in the Supabase provider settings, not this repository.
5. Add the same two public environment variables to the Vercel project and redeploy.

The migration creates private per-user profile rows, an `avatars` bucket, and row/storage policies. Rating and match-stat columns start at 1000/zero and cannot be changed through the browser profile editor. Match-result updates should be connected after authoritative online game results are available.
