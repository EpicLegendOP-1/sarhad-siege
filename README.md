# Sarhad Siege

A first-person shooter that runs in the browser, made by Epic Studios.

It is a plain static site (HTML, CSS and JavaScript), so it needs no build step.
Open `index.html` through any web server, or deploy the repository to Vercel as is.

## Online accounts (Supabase)

Accounts, saves, the shared leaderboard, bans and the menu announcement are stored in Supabase.
The project address and publishable key are in `js/config.js`. The publishable key is meant to be public;
the security rules in `supabase/setup.sql` decide what players can do.

Setup, once:

1. In Supabase, open **SQL Editor**, paste all of `supabase/setup.sql`, and press **Run**.
2. In **Authentication > Sign In / Providers > Email**, turn **Confirm email** off and save.
   (Usernames are turned into made-up sign-in emails, so no confirmation email could ever arrive.)
3. Create your own account in the game, then run this in the SQL Editor with your username to unlock the control panel:
   `insert into public.admins (user_id) select id from public.profiles where lower(username) = lower('YOUR_USERNAME') on conflict do nothing;`

How scores are protected: players cannot write the leaderboard directly. When a match starts the server notes the time,
and when it ends the result is only accepted if it fits the time the match really took. This stops obviously fake scores,
but a determined cheater can still send believable fake results, because the game itself runs in the player's browser.

If Supabase cannot be reached, the game falls back to keeping accounts and scores in the player's own browser.
