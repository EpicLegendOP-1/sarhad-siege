/* Sarhad Siege · packs the whole game into a folder for the apps (Android .apk, Windows .exe, Linux .deb).
   Usage: node app/scripts/prepare-web.mjs <out folder> <platform: android|windows|linux> [version]
   - takes the game files from the repository root (the same files the website uses)
   - puts three.js and the fonts inside the app, so the game loads nothing from any website
   - turns off the website's service worker (the app already has every file)
   - adds js/appinfo.js (platform + version) and, on Android, js/appupdate.js (the "Update available" popup)
   - runs build.mjs (the scrambled, site-locked build). Inside the apps the game runs at https://localhost
     (Android) or app://localhost (desktop); the host lock already allows "localhost".
   Online it only talks to Supabase (logins, saves, leaderboard, Duels), plus GitHub to check for a new version.
   Copyright (c) Epic Studios. All rights reserved. */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APP, '..');
const OUT = path.resolve(process.argv[2] || path.join(APP, 'www'));
const PLATFORM = process.argv[3] || 'android';
const VERSION = (process.argv[4] || process.env.APP_VERSION || fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim()).replace(/^v/, '');
if (!['android', 'windows', 'linux'].includes(PLATFORM)) throw new Error('platform must be android, windows or linux');
const SRC = path.join(path.dirname(OUT), '.web-src-' + PLATFORM);

/* never put these in the app */
const SKIP = new Set(['.git', '.github', '.vercel', 'app', 'desktop', 'node_modules', 'dist', 'supabase', 'download', '.well-known', 'api', 'VERSION',
  'sw.js', 'vercel.json', 'README.md', 'LICENSE', '.gitignore', 'package-lock.json', 'CLAUDE.md', 'GEMINI_HANDOFF.md', 'site.webmanifest']);

fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(SRC, { recursive: true });
for (const f of fs.readdirSync(ROOT)) if (!SKIP.has(f)) fs.cpSync(path.join(ROOT, f), path.join(SRC, f), { recursive: true });

// three.js inside the app
const THREE_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
if (!html.includes(THREE_CDN)) throw new Error('three.js tag not found in index.html; update app/scripts/prepare-web.mjs');
html = html.replace(THREE_CDN, '<script src="js/vendor/three.min.js"></script>');
const require = createRequire(path.join(APP, 'package.json'));
fs.copyFileSync(require.resolve('three/build/three.min.js'), path.join(SRC, 'js/vendor/three.min.js'));

// fonts inside the app
const FONT_IMPORT = /@import url\('https:\/\/fonts\.googleapis\.com[^']*'\);?/;
const styleFile = path.join(SRC, 'css/style.css');
const style = fs.readFileSync(styleFile, 'utf8');
if (!FONT_IMPORT.test(style)) throw new Error('font @import not found in css/style.css; update app/scripts/prepare-web.mjs');
fs.writeFileSync(styleFile, style.replace(FONT_IMPORT, ''));
fs.cpSync(path.join(APP, 'fonts'), path.join(SRC, 'fonts'), { recursive: true });
fs.renameSync(path.join(SRC, 'fonts/fonts.css'), path.join(SRC, 'css/fonts.css'));
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<link rel="stylesheet" href="css/fonts.css">\n<link rel="stylesheet" href="css/style.css">');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '');

// app info + update popup (game scripts must be plain <script src> tags before main.js, see build.mjs)
fs.writeFileSync(path.join(SRC, 'js/appinfo.js'),
  `window.SS_APP=Object.freeze({platform:${JSON.stringify(PLATFORM)},version:${JSON.stringify(VERSION)}});\n`);
let extra = '<script src="js/appinfo.js"></script>\n';
if (PLATFORM === 'android') {
  fs.copyFileSync(path.join(APP, 'scripts/appupdate.js'), path.join(SRC, 'js/appupdate.js'));
  extra += '<script src="js/appupdate.js"></script>\n';
}
if (!html.includes('<script src="js/main.js"></script>')) throw new Error('main.js tag not found in index.html');
html = html.replace('<script src="js/main.js"></script>', extra + '<script src="js/main.js"></script>');
fs.writeFileSync(path.join(SRC, 'index.html'), html);

// no service worker in the app
const main = path.join(SRC, 'js/main.js');
const mainSrc = fs.readFileSync(main, 'utf8');
if (!mainSrc.includes("if('serviceWorker' in navigator")) throw new Error('service worker line not found in js/main.js');
fs.writeFileSync(main, mainSrc.replace("if('serviceWorker' in navigator", "if(false&&'serviceWorker' in navigator"));

console.log('Running the protected build (build.mjs)...');
if (!fs.existsSync(path.join(SRC, 'node_modules'))) {
  if (fs.existsSync(path.join(ROOT, 'node_modules'))) fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(SRC, 'node_modules'), 'junction');
  else execSync('npm ci --no-audit --no-fund', { cwd: SRC, stdio: 'inherit' });
}
execSync('node build.mjs', { cwd: SRC, stdio: 'inherit' });
fs.cpSync(path.join(SRC, 'dist'), OUT, { recursive: true });
fs.rmSync(SRC, { recursive: true, force: true });

// the app must not load anything from a website: stop if any http(s) script, style or font is left
const left = [];
for (const f of fs.readdirSync(OUT, { recursive: true })) {
  if (!/\.(html|css)$/.test(f)) continue;
  const t = fs.readFileSync(path.join(OUT, f), 'utf8');
  for (const m of t.matchAll(/(?:src|href)="(https?:[^"]+)"|url\(['"]?(https?:[^)'"]+)/g)) left.push(f + ': ' + (m[1] || m[2]));
}
if (left.length) throw new Error('these still load from the web:\n' + left.join('\n'));
console.log(`Game (${PLATFORM} ${VERSION}) packed into ${OUT}`);
