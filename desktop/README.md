# Sarhad Siege · Windows and Linux app (Electron)

The whole game is packed inside (`www/`, made by `../app/scripts/prepare-web.mjs`) and served at `app://localhost`,
so nothing is loaded from the website. Online it only talks to Supabase and GitHub Releases.

- Windows: `SarhadSiege-Setup.exe` (NSIS installer). Linux: `SarhadSiege.deb`.
- Updates: `electron-updater` checks the newest GitHub Release when the game opens (and every 2 hours), downloads it,
  and asks to restart. Releases are made by `.github/workflows/release.yml` when the number in `VERSION` changes on main.

Build by hand: `npm ci` (repo root, `app/`, `desktop/`), then in `desktop/`:
`node ../app/scripts/prepare-web.mjs www linux 1.0.1 && npm run dist:linux` (or `windows` + `dist:win` on Windows).
