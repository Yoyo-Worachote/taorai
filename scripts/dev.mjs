// Runs the game server (auto-restart) and the Vite dev server together.
import { spawn } from 'node:child_process';
const run = (...args) => spawn(process.execPath, args, { stdio: 'inherit' });
const kids = [
  run('--watch', '--disable-warning=ExperimentalWarning', '--env-file-if-exists=.env', 'server/index.ts'),
  run('node_modules/vite/bin/vite.js'),
];
const stop = () => { for (const k of kids) k.kill(); process.exit(); };
for (const k of kids) k.on('exit', stop);
process.on('SIGINT', stop);
