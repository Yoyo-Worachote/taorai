# Taorai เท่าไหร่?

An online party game for 3–10 friends, in Thai and English. One player asks a question with a number for an answer, everyone else guesses, then all bet points on the guesses. Closest without going over wins.

## Run it

Double-click `start.cmd`, then open <http://localhost:8787>. The first start installs packages and builds the page (a minute or two); later starts take seconds. Or, with Node.js 22.18+ on your PATH:

```
npm ci
npm run build
npm start
```

To try it alone, open three different browsers (or private windows): one browser holds one seat per room.

To let others on your network play, put `HOST=0.0.0.0` in a `.env` file, restart, and share `http://<your computer's IP>:8787`. Windows may ask to allow Node.js through the firewall. To play over the internet, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Game data (rooms, saved question lists) is kept in `data/taorai.db`. Copy that file while the server is stopped to back it up.

## Node.js

`start.cmd` first looks for a portable Node.js in `.tools\node\` and uses it if present; otherwise it uses the Node.js on your PATH. The portable copy is not in Git. This is how it was made, and how to make it again on a new computer:

1. Download `node-v24.24.0-win-x64.zip` and `SHASUMS256.txt` from <https://nodejs.org/dist/v24.24.0/>.
2. Check the zip against its line in `SHASUMS256.txt`:
   ```powershell
   (Get-FileHash node-v24.24.0-win-x64.zip -Algorithm SHA256).Hash
   ```
3. Unzip it and rename the folder inside to `node`, so that `.tools\node\node.exe` exists.

Nothing is installed system-wide and nothing outside the project folder changes. To use that Node.js in a terminal, run `$env:Path = "$PWD\.tools\node;$env:Path"` in PowerShell first. Installing Node.js normally from nodejs.org works too; then `.tools` is not needed.

The npm scripts call each tool through `node` by path (for example `node node_modules/vite/bin/vite.js`), because the `&` in this folder's name breaks npm's usual Windows shortcuts.

## AI questions

Off until you add a key. Without one, the game uses 88 built-in questions and says so. To add one safely, see [docs/AI-SETUP.md](docs/AI-SETUP.md).

## Develop

| Command | Does |
| --- | --- |
| `npm run dev` | Server and client with live reload, at <http://localhost:5173> |
| `npm run check` | Types, lint, unit and integration tests, production build |
| `npm run test:e2e` | Full game in real browsers (build first; needs Edge or Chrome) |

`shared/` rules and types, `server/` the game server, `client/` the web page, `tests/`. Start reading at `server/room.ts`: it is the whole game. Project status is in [PROGRESS.md](PROGRESS.md), the checklist in [TASKS.md](TASKS.md), the reasons behind choices in [DECISIONS.md](DECISIONS.md). `CLAUDE.md` holds instructions for Claude Code.
