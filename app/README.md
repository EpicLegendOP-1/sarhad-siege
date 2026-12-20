# Sarhad Siege · Android app (Capacitor)

The whole game is packed inside the app (no website is loaded). Online it only talks to Supabase (accounts, saves,
leaderboard, Duels) and to GitHub to check for a new version. Inside the phone the game runs at `https://localhost`,
which the host lock in `build.mjs` allows.

- `scripts/prepare-web.mjs` packs the game (also used by `desktop/` for Windows and Linux): runs the protected build,
  puts three.js and the fonts (`fonts/`) inside, removes the service worker, adds `js/appinfo.js`.
- `scripts/appupdate.js` is the "Update available" popup: it compares the app version with the newest GitHub Release
  and offers the new `SarhadSiege.apk`.

## Releases

Changing the number in the `VERSION` file and merging it into main runs `.github/workflows/release.yml`, which builds the APK, EXE and DEB and publishes them
on a GitHub Release. The APK needs the repo secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEY_PASSWORD`.
`versionCode` comes from the version: 1.2.3 → 10203.

## Build by hand

Needs Node 24, Java 21 and the Android SDK.

1. `npm ci` in the repo root and in `app/`
2. `node scripts/prepare-web.mjs www android 1.0.1 && npx cap sync android`
3. Put `keystore.properties` in `app/android/` (storeFile, storePassword, keyAlias=upload, keyPassword)
4. `cd android && ./gradlew assembleRelease -PappVersion=1.0.1` (or `bundleRelease` for Google Play)

`keystore.properties` and the `.jks` key file are **never** committed. Every APK must be signed with the same key.
