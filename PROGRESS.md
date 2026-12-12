# Progress

**Status, 12 December 2026:** every feature in the specification is built and works locally. What remains needs an account, a key, Docker, or a person: a real AI provider, an online deployment, real devices, and a native-speaker review.

## Run it

Double-click `start.cmd` → <http://localhost:8787>. Details in [README.md](README.md), AI keys in [docs/AI-SETUP.md](docs/AI-SETUP.md), deployment in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), checklist in [TASKS.md](TASKS.md).

## Test results (12 December 2026)

| Check | Result |
| --- | --- |
| Unit and integration | 106 of 106 pass |
| End-to-end, Microsoft Edge | 16 of 16 checks pass |
| Types, lint, production build | Clean |
| `npm audit` | 0 known vulnerabilities |
| `start.cmd` from a clean copy (no `node_modules`, no `dist`, no Node on PATH, behind a proxy) | Installed, built and served; `/healthz` and an invite link return 200 |
| Docker runtime layout, rebuilt by hand (Docker not installed) | Served the page, passed the `HEALTHCHECK` command, created a room, wrote to `DB_PATH` |

The end-to-end test plays a four-person, four-round game: emulated desktop, tablet and phone sizes, two players in Thai and two in English. It checks scores on every screen, that no answer reaches a guesser, reload, dropped connections, rematch, host transfer, the library, and a ten-player table with a 320-pixel screen.

## Session 2 (12 December 2026)

- Renamed `# CLAUDE.md` to `CLAUDE.md`. Claude Code now loads it at session start; this session's context showed it as project instructions.
- Rechecked the specification section by section against the code; no missing features found.
- Added countdowns to the two phases that move on by themselves (guesses on show, 8 s; bets on show, 20 s). Before, the screen changed with no warning.
- AI: turned on Anthropic's server-side refusal fallback for current Claude models. Added `ANTHROPIC_BASE_URL` support, used by a new test that checks the exact request and reply handling against a local stand-in server. Found that SDK 1.x sends the key as an `Authorization` header.
- `start.cmd` now routes AI requests through a company proxy when `HTTPS_PROXY` is set. Node ignores that variable otherwise, and a `.env` line does not help.
- `render.yaml` asks for `ANTHROPIC_API_KEY` when the blueprint is created, without storing it in Git.
- New [docs/AI-SETUP.md](docs/AI-SETUP.md); README now explains the portable Node.js and how to recreate it; deployment guide states exactly what was and was not verified.

## Security review

Tested: answers, guesses and bets stay hidden until their reveal; only the server scores; role and phase checks on every action; seats need a secret token; malformed, oversized and rapid messages are refused; other websites cannot connect; room-code guessing is limited; libraries are private; spreadsheet formulas in exports are neutralised. Keys are read only from the server's environment and never logged; `.env` is excluded from Git and Docker.

Accepted risks: a removed player who knows the code can rejoin; a person can open a second seat; there is no limit on connections per address.

## Not verified

- **Real AI provider.** No key was available. Only local stand-in servers were tested.
- **`docker build` and Render.** Docker is not installed, and deploying needs your account and approval.
- **Physical phones, Safari, Firefox.** Only Edge was used.
- **Bank facts** were written from general knowledge and not checked against their listed sources.
- **Thai wording** has had no native-speaker review.

## Known limits

- Free hosting loses rooms and saved questions when it sleeps (see deployment guide).
- On a 320-pixel screen with long names, the round-score table scrolls sideways.
- No known bugs.

## External things still needed

- An AI key (optional), from the Claude Console or another provider.
- A GitHub repository and a hosting account (for example Render) to play over the internet.

## Next

1. Play a real game with friends on your network.
2. Add an AI key if you want fresh questions, and play one AI round to confirm it.
3. Choose hosting and deploy; build the Docker image once first if you use Docker.
