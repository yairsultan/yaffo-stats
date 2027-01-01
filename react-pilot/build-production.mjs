import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
// Every production build stamps a fresh version into the bundle and into version.json,
// so a stale cached page detects the newer deploy and reloads itself once (see pilot-app.jsx).
const version = Date.now().toString(36);
const build = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit', env: { ...process.env, VITE_APP_MODE: 'production', VITE_APP_VERSION: version } });
if (build.status) process.exit(build.status);
for (const name of readdirSync('dist')) if (/\.(js|css)$/.test(name)) copyFileSync(resolve('dist', name), resolve('..', name));
// The photos are committed at the repo root; only a local mirror lives in react-pilot/players.
if (existsSync(resolve('players'))) cpSync(resolve('players'), resolve('..', 'players'), { recursive: true });
let html = readFileSync('dist/pilot.html', 'utf8').replace('<title>פיילוט ניווט · הפועל יפו צעירים</title>', '<title>הפועל יפו צעירים · סטטיסטיקות עונה</title>');
html = html.replace('</body>', '<noscript>יש להפעיל JavaScript כדי לצפות בנתוני המשחקים.</noscript></body>');
html = html.replace('<meta name="viewport"', '<meta http-equiv="Cache-Control" content="no-cache"><meta name="viewport"');
writeFileSync('../index.html', html);
writeFileSync('../version.json', JSON.stringify({ v: version }));
console.log('Updated root HTML, hashed assets and version.json. Root games.json and fixtures.json were not rewritten.');
