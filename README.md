# Taorai เท่าไหร่?

An online party game for 3–10 friends, in Thai and English. One player asks a question with a number for an answer, everyone else guesses, then all bet points on the guesses. Closest without going over wins.

## Run it

Double-click `start.cmd`, then open <http://localhost:8787>. Or, with Node.js 22.18+ on your PATH:

```
npm ci
npm run build
npm start
```

To try it alone, open three different browsers (or private windows): one browser holds one seat per room.

To let others on your network play, put `HOST=0.0.0.0` in a `.env` file, restart, and share `http://<your computer's IP>:8787`. Windows may ask to allow Node.js through the firewall. To play over the internet, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## AI questions

Off until you add a key: copy `.env.example` to `.env` and fill it in. Without one, the game uses 88 built-in questions and says so.

## Develop

| Command | Does |
| --- | --- |
| `npm run dev` | Server and client with live reload, at <http://localhost:5173> |
| `npm run check` | Types, lint, unit and integration tests, production build |
| `npm run test:e2e` | Full game in real browsers (build first; needs Edge or Chrome) |

`shared/` rules and types, `server/` the game server, `client/` the web page, `tests/`. Start reading at `server/room.ts`: it is the whole game.
