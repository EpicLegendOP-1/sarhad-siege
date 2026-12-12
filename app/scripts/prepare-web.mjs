/* Sarhad Siege · copies the game into app/www for the Android app.
   - takes the game files from the repository root (the same files the website uses)
   - puts three.js inside the app instead of loading it from a CDN, so the game opens faster
   - turns off the website's service worker (the app already has every file)
   - if the repository has build.mjs (the scrambled, site-locked build), runs it, so the app gets the protected game
   The app's address inside the phone is https://localhost, which the build's host lock already allows.
   Copyright (c) Epic Studios. All rights reserved. */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const APP = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = path.resolve(APP, '..');
const SRC = path.join(APP, '.web-src');
const WWW = path.join(APP, 'www');

/* never put these in the app */
const SKIP = new Set(['.git', '.github', '.vercel', 'app', 'node_modules', 'dist', 'supabase', 'download', '.well-known',
  'sw.js', 'vercel.json', 'README.md', 'LICENSE', '.gitignore', 'package-lock.json']);

fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(SRC);
for (const f of fs.readdirSync(ROOT)) if (!SKIP.has(f)) fs.cpSync(path.join(ROOT, f), path.join(SRC, f), { recursive: true });

// three.js inside the app
const THREE_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
if (!html.includes(THREE_CDN)) throw new Error('three.js tag not found in index.html; update scripts/prepare-web.mjs');
html = html.replace(THREE_CDN, '<script src="js/vendor/three.min.js"></script>');
fs.writeFileSync(path.join(SRC, 'index.html'), html);
fs.copyFileSync(path.join(APP, 'node_modules/three/build/three.min.js'), path.join(SRC, 'js/vendor/three.min.js'));

// no service worker in the app
const main = path.join(SRC, 'js/main.js');
const mainSrc = fs.readFileSync(main, 'utf8');
fs.writeFileSync(main, mainSrc.replace("if('serviceWorker' in navigator", "if(false&&'serviceWorker' in navigator"));

if (fs.existsSync(path.join(SRC, 'build.mjs'))) {
  console.log('Running the protected build (build.mjs)...');
  execSync('npm install --no-audit --no-fund', { cwd: SRC, stdio: 'inherit' });
  execSync('node build.mjs', { cwd: SRC, stdio: 'inherit' });
  fs.cpSync(path.join(SRC, 'dist'), WWW, { recursive: true });
} else {
  for (const f of ['package.json']) fs.rmSync(path.join(SRC, f), { force: true });
  fs.cpSync(SRC, WWW, { recursive: true });
}
fs.rmSync(SRC, { recursive: true, force: true });
console.log('Game copied to app/www');
