# Sarhad Siege · Android app (Google Play)

A real Android app made with Capacitor. The game files are packed inside the app (no browser needed), and it still
uses the same Supabase database for accounts, saves, the leaderboard and duels. Inside the phone the game runs at
`https://localhost`, which the site lock in `build.mjs` already allows.

## Make a new .aab (after changing the game)

Needs Node 24, Java 21 and the Android SDK (Android Studio installs it).

1. `cd app && npm install`
2. `npm run sync` (copies the game into the app; runs the protected build if `build.mjs` exists)
3. Raise `versionCode` (and `versionName`) in `android/app/build.gradle`. Google Play refuses a number it has seen before.
4. Put `keystore.properties` in `app/android/` (it points to your upload key file and holds its password).
5. `cd android && ./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`

## The upload key

`keystore.properties` and the `.jks` key file are **never** committed (see `.gitignore`). Keep two backups.
If the upload key is lost, Google Play support can reset it, but that takes days.
