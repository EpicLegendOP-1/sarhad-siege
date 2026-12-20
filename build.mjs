/* Sarhad Siege · build for the live site (Vercel runs this: see vercel.json).
   Joins the game's own scripts (in the order index.html lists them) into one closed bundle, so nothing of the game
   is reachable from the browser console, then shrinks and scrambles it. Libraries in js/vendor and from CDNs are left as is.
   The readable source stays in this repository; only dist/ is put online.
   Copyright (c) Epic Studios. All rights reserved. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { minify } from 'terser';
import JavaScriptObfuscator from 'javascript-obfuscator';
import * as acorn from 'acorn';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
/* the game only runs on these addresses. Add your own domain here if you get one. */
/* localhost is also the Android app (Capacitor serves the game at https://localhost) */
const HOSTS = ['sarhadsiege2.vercel.app', 'sarhadseige2.vercel.app', 'localhost', '127.0.0.1'];
const HOST_PREFIXES = ['sarhadsiege2-', 'sarhadseige2-']; // Vercel preview links, like sarhadseige2-git-branch-name.vercel.app
const SITE = 'https://sarhadsiege2.vercel.app';
/* never copied to the live site */
const SKIP = new Set(['.git', '.github', 'node_modules', 'dist', 'supabase', 'api', 'app', 'desktop', 'VERSION', 'build.mjs', 'package.json', 'package-lock.json',
  '.gitignore', 'README.md', 'LICENSE', 'vercel.json', '.vercel']);
const NOTICE = '/* Sarhad Siege © ' + new Date().getFullYear() + ' Epic Studios. All rights reserved. Copying, re-hosting or changing this game is not allowed. Play it at ' + SITE + ' */\n';

const lock = `(function(){var h=location.hostname,ok=${JSON.stringify(HOSTS)}.indexOf(h)>=0||(${JSON.stringify(HOST_PREFIXES)}.some(function(p){return h.indexOf(p)===0})&&/\\.vercel\\.app$/.test(h));
if(!ok||window.top!==window&&!${JSON.stringify(HOSTS)}.some(function(x){try{return window.top.location.hostname===x}catch(e){return false}})){
document.documentElement.innerHTML='<body style="background:#111;color:#eee;font:18px sans-serif;text-align:center;padding:60px 20px">'+
'<h2>This is not the official Sarhad Siege</h2><p>Play the real game at <a style="color:#ffb44d" href="${SITE}">${SITE.replace('https://', '')}</a></p></body>';
if(window.top!==window)try{window.top.location=${JSON.stringify(SITE)}}catch(e){}
throw new Error('unofficial copy');}})();\n`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);

function copy(rel) {
  const src = path.join(ROOT, rel), dst = path.join(OUT, rel), st = fs.statSync(src);
  if (st.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const f of fs.readdirSync(src)) copy(path.join(rel, f)); }
  else fs.copyFileSync(src, dst);
}

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const tagRe = /<script\s+src="(js\/(?!vendor\/)[^"]+\.js)"\s*><\/script>\s*\n?/g;
const game = [...html.matchAll(tagRe)].map(m => m[1]);
if (!game.length) throw new Error('no game scripts found in index.html');
// any other way of loading a game script would sit outside the closed bundle and break, so stop the build instead
for (const m of html.matchAll(/<script\b[^>]*>/g)) {
  const t = m[0], src = (t.match(/src="([^"]+)"/) || [])[1];
  if (!src) throw new Error('index.html has an inline <script>; move it into a js/ file: ' + t);
  if (/^js\/(?!vendor\/)/.test(src) && !/^<script\s+src="[^"]+"\s*>$/.test(t)) throw new Error('write game scripts as <script src="js/name.js"></script>: ' + t);
}
const used = new Set(game);

// 1) one closed bundle: the files still share their top-level names with each other, but not with the page
/* Separate scripts see a later file's top-level const/let as "not declared yet" (typeof X gives 'undefined').
   In one shared scope that would throw instead, so top-level const/let become var, which behaves like before. */
function hoistable(code, file) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true });
  let out = code;
  for (const n of ast.body.slice().reverse()) {
    if (n.type === 'VariableDeclaration' && n.kind !== 'var') out = out.slice(0, n.start) + 'var' + out.slice(n.start + n.kind.length);
  }
  return out;
}
let src = game.map(f => '/* ' + f + ' */\n' + hoistable(fs.readFileSync(path.join(ROOT, f), 'utf8'), f)).join('\n;\n');
src = '(function(){\n' + src + '\n})();';

// 2) shrink and rename everything inside
const min = await minify(src, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
if (!min.code) throw new Error('minify failed');

// 3) scramble (light settings so the game keeps its speed)
const obf = JavaScriptObfuscator.obfuscate(min.code, {
  compact: true, target: 'browser', seed: 7,
  stringArray: true, stringArrayThreshold: 0.75, stringArrayEncoding: [], stringArrayRotate: true, stringArrayShuffle: true,
  stringArrayIndexShift: true, stringArrayWrappersCount: 1, stringArrayWrappersType: 'variable',
  controlFlowFlattening: false, deadCodeInjection: false, selfDefending: false, debugProtection: false,
  numbersToExpressions: false, simplify: true, splitStrings: false, transformObjectKeys: false,
  identifierNamesGenerator: 'hexadecimal', renameGlobals: false, unicodeEscapeSequence: false,
}).getObfuscatedCode();

const bundle = NOTICE + lock + obf + '\n';
const name = 'js/game.' + crypto.createHash('sha256').update(bundle).digest('hex').slice(0, 10) + '.js';

// 4) copy everything else, except the readable game scripts
for (const f of fs.readdirSync(ROOT)) {
  if (SKIP.has(f)) continue;
  if (f === 'js') {
    fs.mkdirSync(path.join(OUT, 'js'));
    for (const g of fs.readdirSync(path.join(ROOT, 'js'))) { if (!used.has('js/' + g)) copy(path.join('js', g)); }
    continue;
  }
  copy(f);
}
fs.writeFileSync(path.join(OUT, name), bundle);

// 5) the page loads the one bundle where the last game script used to be
let n = 0;
html = html.replace(tagRe, () => (++n === game.length ? '<script src="' + name + '"></script>\n' : ''));
html = html.replace(/<html([^>]*)>/i, '<!-- Sarhad Siege © Epic Studios. All rights reserved. -->\n<html$1>');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('Built', game.length, 'scripts into', name, '(' + Math.round(bundle.length / 1024) + ' KB)');
