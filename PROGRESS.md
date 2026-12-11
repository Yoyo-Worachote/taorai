# Progress

**Status, 11 December 2026:** every feature in the specification is built and works locally. About 95% complete: what remains needs an account, a key or a person.

## Run it

Double-click `start.cmd` → <http://localhost:8787>. Details in [README.md](README.md), deployment in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), full checklist in [TASKS.md](TASKS.md).

## Test results

| Check | Result |
| --- | --- |
| Unit and integration | 105 of 105 pass |
| End-to-end, Microsoft Edge | 16 of 16 checks pass |
| Types, lint, production build | Clean |
| `npm audit` | 0 known vulnerabilities |

The end-to-end test plays a four-person, four-round game: emulated desktop, tablet and phone sizes, two players in Thai and two in English. It checks scores on every screen, that no answer reaches a guesser, reload, dropped connections, rematch, host transfer, the library, and a ten-player table with a 320-pixel screen.

## Security review

Tested: answers, guesses and bets stay hidden until their reveal; only the server scores; role and phase checks on every action; seats need a secret token; malformed, oversized and rapid messages are refused; other websites cannot connect; room-code guessing is limited; libraries are private; spreadsheet formulas in exports are neutralised.

Accepted risks: a removed player who knows the code can rejoin; a person can open a second seat; there is no limit on connections per address.

## Not verified

- **Real AI provider.** No key was available. Only simulated providers were tested.
- **Docker image and Render.** Neither could be run here.
- **Physical phones, Safari, Firefox.** Only Edge was used.
- **Bank facts** were written from general knowledge and not checked against their listed sources.
- **Thai wording** has had no native-speaker review.

## Known limits

- Free hosting loses rooms and saved questions when it sleeps (see deployment guide).
- On a 320-pixel screen with long names, the round-score table scrolls sideways.
- No known bugs.

## Next

1. Play a real game with friends on your network.
2. Add an AI key if you want fresh questions.
3. Choose hosting and deploy.
