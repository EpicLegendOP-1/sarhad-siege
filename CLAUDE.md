# CLAUDE.md: Sarhad Siege

Instructions and background for AI coding assistants (Claude Code, Gemini, Antigravity, Copilot and others) working in this repository.
There are no secrets in this file, and none may ever be added to it.

## Owner and how to work with him

- The game is **Sarhad Siege** by **Epic Studios**. The owner is **Amir** (GitHub `EpicLegendOP-1`).
- Amir is a beginner. Explain in short, plain steps and say exactly which button to press.
- **No compromises on quality.** On High, Epic and Ultra, guns, maps and models stay at full quality. Make things faster with smart tricks (merging meshes, instancing, LOD), never by making them look worse. Only Low may scale things down. Amir's FPS: Medium ~60, High ~60, Epic ~40, Ultra ~20. New work must not lower these.
- **Keep all art and names original.** Ideas can come from popular shooters, but never copy them, and never write another game's name in code, UI, comments or files. All models, textures and sounds are made in code (procedural).
- Build only what Amir asks for. Test in a real browser and check the console before handing over.
- Balance numbers (damage, HP, prices) are Amir's choices. When he asks for a change, report the old and new numbers.
- Never merge to `main`, push to the live branch, or run anything against the live database without Amir's OK.

## Secrets: never in code, chats or commits

Never ask for, paste or commit any of these: the Supabase **service_role / secret key**, database password, admin login password, Android keystore (`*.jks`) or its password (`app/android/keystore.properties` is git-ignored), or the GitHub, Vercel and Play Console passwords.
The Supabase **URL and publishable key** in `js/config.js` are public by design. The row-level security rules decide what players can do.

## What the game is

- A browser FPS. Three.js r128 from cdnjs, plain JavaScript and no framework. Plays on PC and phones (touch controls, aim assist, optional auto-shoot).
- Live site: **https://sarhadsiege.vercel.app** (new address since Dec 12, 2026; the old https://sarhadseige2.vercel.app may still work).
- Wave survival on 4 maps: Wagah, Khokhrapar, Torkham and Taftan. There are 4 waves per map.
- Enemies: Brawler, Shooter, Drone and Spray Spammer, plus two bosses. The Juggernaut has a shield, a charge, a ground slam and a rage phase. The Titan has a shield, can fly, drops bombs, summons enemies and has a rage phase.
- Primaries: Assault Rifle, Burst Carbine, Shotgun, Crossbow, Sniper, Grenade Launcher. Secondaries: Pistol, Revolver, SMG, Spray, Flare Gun, Daggers (double jump).
- Players buy weapons in the shop with in-game money. There is also a Drone Strike ability (F), an ammo refill (B) and ammo pouch upgrades.
- Duels are an online 1v1 mode. Players vote on the map, play first to 5 rounds with a 90 s round clock, and the rival is shown as a blocky character with one of 12 free original skins.
- Accounts, saves, the leaderboard (best, damage, kills, wins, money), bans, the owner Control panel and the menu announcement all run on Supabase. If Supabase can't be reached, the game falls back to localStorage.
- Settings: graphics Low to Ultra, Sharpness (auto/full/fast), FPS counter, GUI size, key rebinding and a HUD layout editor.
- The game installs as a PWA (`sw.js`, `site.webmanifest`). The Android app is in section "Android".
- The account `Admin` is the owner's test account. Everything is unlocked for it and it never appears on leaderboards.

## Repository layout

Static site at the repo root: `index.html`, `css/`, `js/`, `images/`, `icons/`, `sw.js`, `.well-known/assetlinks.json` (TWA link), `download/SarhadSiege.apk` (the menu's download button), `supabase/*.sql`.

### Script order (important)

`index.html` loads plain `<script src="js/x.js"></script>` tags. Later files wrap or override functions from earlier ones, so keep this order:

```
three.min.js (cdnjs r128) > core > world > weapons > player > enemies > vendor/supabase > config > auth > waves >
visuals > vendor/three-post > graphics > gunmodels > gunsound > gunanim > enemymodels > bigmaps > props > ui >
controls > admin > perf > duel > rivalgun > skins > uifx > main (always last)
```

- If the site gets a new web address, add it to `HOSTS` / `HOST_PREFIXES` in build.mjs (PR #25), or the protected build refuses to run there.
- Add new files as plain script tags. Do not use `type="module"` or inline scripts, because the protected build (PR #25) needs plain tags.
- When you change any cached file, bump `CACHE` in `sw.js` (currently `ss-v13`).

### What lives where

| File | Contents |
|---|---|
| core.js | SETTINGS, key binds (BINDS), MATCH, helpers |
| world.js / bigmaps.js / props.js | Maps (BUILD[id]). bigmaps adds size, buildings and spawn distances (22 to 48 m). props adds trucks and train cars. |
| weapons.js | Guns, prices, shooting. Prices must match the `shop_prices` table (see "Database"). |
| player.js | Movement, slide, jump, freeSpot()/unstick() |
| enemies.js / enemymodels.js | Enemy AI, makeEnemy, damageEnemy, and detailed soldiers with near/far LOD |
| visuals.js / graphics.js | Visuals only. SETTINGS.gfx levels, procedural textures, bloom, basePR() |
| gunmodels.js / gunsound.js / gunanim.js | 12 procedural guns and hands, synthesised sounds, recoil, sway, reloads, inspect (V) |
| perf.js | Joins static meshes per surface, FPS counter, auto resolution |
| auth.js / config.js / admin.js | Login and saves, Supabase settings, owner Control panel |
| duel.js / rivalgun.js / skins.js | Duels (css/duel.css, css/skins.css) |
| ui.js / controls.js / uifx.js | Menus, HUD, layout editor, UI animations and sounds |

### Rules learned the hard way

- perf.js keeps hidden originals of joined meshes, because bullets, line of sight and hitboxes raycast against them. Build new world parts before `upgradeWorld`, and enemy parts inside `makeEnemy`, so they get joined.
- Never dispose the warm-up enemy materials. Doing so brings back the stutter when enemies spawn.
- Medium uses MeshLambertMaterial. Measure speed with draw calls (`renderer.info.render.calls`) and compare screenshots, not just milliseconds.
- Custom ShaderMaterials drawn into the env map must output `linearToOutputTexel`, or they render white. Do not add tone mapping, because ACES washed the colours out.
- On Torkham the cliffs sit at |x| 15.5 to 22, so keep new pieces within |x| <= 14.
- Headshots: the neck counts as head, but the chest band is NOT a headshot.
- The ADS dot `sight.y` must equal the holo/dot y in gunmodels.js.
- HUD `.pl` panels must not get CSS transform animations, because the layout editor uses transform. Animate their children instead.

## Git, PRs and deploying (Vercel)

- Repo: https://github.com/EpicLegendOP-1/sarhad-siege. It is public at the moment, and Amir plans to make it private.
- **Live branch:** `claude/project-thread-am459k` is the default branch, and Vercel deploys it to the live site https://sarhadsiege.vercel.app. `main` is kept equal to it.
- Workflow: pull the latest code, make a new branch, commit, push and open a PR into `main`. Vercel posts a preview link on the PR. After Amir approves, merge into `main`, then bring `claude/project-thread-am459k` up to `main` so the live site updates.
- Several AI tools work on this repo. Always pull before starting work, keep branches small, and never force-push someone else's branch.

## Database (Supabase)

- Supabase project in Singapore: `https://jrmuxfofqqclridphbmd.supabase.co` (also in js/config.js).
- Usernames become sign-in emails `name@<project host>`. "Confirm email" must stay OFF.
- AI tools write SQL, and Amir runs it himself in Supabase > SQL Editor. Never use the service_role key.

| SQL file | Purpose |
|---|---|
| setup.sql | profiles, leaderboard, matches, bans, config, admins, grants; start_match / record_match (time-based caps); is_admin, is_banned; row-level security |
| admin_login.sql | Admin login uses a real online owner account |
| gift_weapons.sql | grants: the owner gives weapons |
| bank_money.sql | The Money tab shows the bank balance |
| duel.sql | duels, duel_stats, duel_open, record_duel |
| security.sql (PR #25) | Anti-cheat. Run it BEFORE merging PR #25. |

security.sql adds the following:
- A `profiles_guard` trigger. A save's value (cash plus the shop price of owned, non-gifted guns plus upgrade levels) may not exceed `wallets.earned` plus an allowance.
- The **`shop_prices` table must match the game's prices**. If a game price changes, update that table too.
- `record_match` caps: score 1500+60/s (max 25000), kills 10+0.6/s (max 150), damage 3000+150/s (max 60000), cash 300+20/s (max 6000). Suspicious results are logged to `cheat_flags`.
- Real bans through `admin_ban` / `admin_unban`. The client polls `am_i_banned` every 15 s.

To make an account an owner: `insert into public.admins (user_id) select id from public.profiles where lower(username)=lower('Admin') on conflict do nothing;`

## Duels details

- Supabase Realtime is used for matchmaking: presence `ss-duel-lobby` for quick match, `ss-duel-c-CODE` for private rooms, `ss-online` for the online list and invites.
- Gameplay runs over WebRTC DataChannels (`u` unreliable, `r` reliable). After 8 s without a link it falls back to Realtime broadcast `g`. On the free plan only about 3 relay duels can run at once.
- Players spawn in opposite corners behind a cover wall. Each player uses their own Armory loadout. There is no shop, medkits or Drone Strike in duels.
- A duel counts when the loser reports the loss (quitting counts), it lasted at least 15 s, and the pair has played fewer than 5 that day. Admin is excluded.
- Known weakness: hits are trusted from the attacker's browser, and the receiver only caps the damage.

## Android (Google Play)

- PR #28 (still open) adds `app/`, a Capacitor 9 app. Its applicationId is **`sarhadsiege2.vercel.app`** (required by the Play listing) and its namespace is `com.epicstudios.sarhadsiege`. Target SDK 37, versionCode 10, version 1.0.
- To build: `cd app && npm i && npm run sync && cd android && ./gradlew bundleRelease`. This needs Node 24 and the Android SDK.
- **Raise versionCode for every Play upload.**
- Signing needs Amir's upload key plus `keystore.properties`, which he creates locally. Never commit either one.
- When both PR #25 and PR #28 are merged, add `'app'` to the `SKIP` set in `build.mjs`.
- `.well-known/assetlinks.json` belongs to the older TWA package `app.vercel.sarhadseige2.twa`.

## History (what was built, in order)

- **Before GitHub:** a Unity prototype (abandoned), then a single-file web version, then a modular web version made in Claude chats.
- **PR 1-5 (Dec 10):** Supabase accounts, saves, leaderboard and Control panel. Admin became a real owner account, sign-up was fixed (real email domain), site icon and manifest added, and the owner can gift weapons.
- **PR 6-9 (Dec 11):** GUI size setting, key rebinding, HUD layout editor, Money tab shows the bank, PWA and TWA link, menu button to download the Android app.
- **PR 10-11:** Graphics levels Low to Ultra with new textures, sky and bloom. Speed work: merged meshes, FPS counter, auto resolution.
- **PR 12-13, 15-16, 19, 23-24:** Duels: P2P 1v1, online list, challenges and invites, map vote, score bar and round clock, the rival holds a real gun, fixes.
- **PR 14, 17:** New gun models, hands, animations, sounds and casings. Crossbow reload with a quiver.
- **PR 18, 20:** Detailed soldiers with LOD, bigger maps, trucks and train cars.
- **PR 21-22:** UI upgrade (menus, HUD, sounds), sharper picture, full leaderboard.
- **PR 27:** Red dots line up on Pistol, SMG and Spray. Small SMG nerf.
- **PR 29-30 (Dec 12):** Secondary weapon balance. Duels got corner spawns behind walls, map pictures and blocky skins with a Skins tab.
- **PR 31:** Smoother and more detailed graphics (less overdraw, close-up texture detail, cranes, tower details).
- **Open:** PR #25 (anti-cheat plus a protected, minified build; #26 is a duplicate) and PR #28 (Android app).

## Open to-do

1. Run `security.sql`, then merge PR #25 and close #26.
2. Merge PR #28, then add `'app'` to `SKIP` in build.mjs.
3. Make sure `duel.sql` has been run.
4. Make the repo private, then check that Vercel still has access.
5. Later, only when Amir asks: melee and utility weapons.
