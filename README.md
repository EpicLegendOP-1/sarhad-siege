# Sarhad Siege

A first-person shooter that runs in the browser, made by Epic Studios.

Copyright Epic Studios, all rights reserved (see LICENSE).

The source is plain HTML, CSS and JavaScript: open `index.html` through any web server to play it while working on it.
The live site is built first (`npm run build`, Vercel does this by itself, see `vercel.json`): `build.mjs` joins the
game scripts into one closed, shrunk and scrambled file in `dist/`, and that copy only runs on the official address
(change `HOSTS` in `build.mjs` if the game gets a new domain). New game scripts must be added to `index.html` as
`<script src="js/name.js"></script>` so the build can find them.

## Online accounts (Supabase)

Accounts, saves, the shared leaderboard, bans and the menu announcement are stored in Supabase.
The project address and publishable key are in `js/config.js`. The publishable key is meant to be public;
the security rules in `supabase/setup.sql` decide what players can do.

Setup, once:

1. In Supabase, open **SQL Editor**, paste all of `supabase/setup.sql`, and press **Run**.
2. In **Authentication > Sign In / Providers > Email**, turn **Confirm email** off and save.
   (Usernames are turned into made-up sign-in emails, so no confirmation email could ever arrive.)
3. Sign in to the game as **Admin** (the owner login; it becomes a real online account the first time), then run this in the SQL Editor to unlock the control panel (use another username instead of Admin to make that account an owner):
   `insert into public.admins (user_id) select id from public.profiles where lower(username) = lower('Admin') on conflict do nothing;`

1v1 Duel: run `supabase/duel.sql` in the SQL Editor once for the Duels leaderboard. Players find each other through
Supabase Realtime, then play over a direct browser-to-browser link (WebRTC), so a match uses almost no Supabase messages.
If the direct link cannot open (some phone networks), the match goes through Supabase Realtime instead. A duel counts on
the board when both players finish it, or when one quits.

Anti-cheat and bans: run `supabase/security.sql` once (after the other files). The server then checks every save, so
nobody can have more money and bought items than the server counted them earning; it cuts match results down to what a
real match can give and writes anything suspicious to the `cheat_flags` table; and a ban locks the account itself and
throws the player out of a running game within seconds. Prices in that file (`shop_prices`) must follow the game's prices:
if a price goes down in the game, lower it there too.

How scores are protected: players cannot write the leaderboard directly. When a match starts the server notes the time,
and when it ends the result is only accepted if it fits the time the match really took. This stops obviously fake scores,
but a determined cheater can still send believable fake results, because the game itself runs in the player's browser.

If Supabase cannot be reached, the game falls back to keeping accounts and scores in the player's own browser.
