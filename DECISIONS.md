# Decisions

| Decision | Why |
| --- | --- |
| Name **Taorai** (เท่าไหร่, "how much?"), measuring-tape identity | The name is the question the game asks, in Thai, and easy to say in English. The tape shows guesses from low to high. No trademark search has been done. |
| One Node.js server with WebSockets, not Supabase | All rules and secrets must stay on the server. With Supabase that means splitting the same logic across database functions and access rules, plus an account. One process is simpler to test and runs offline. |
| SQLite built into Node | No database to install or pay for. The cost: one instance only, and it needs a disk that persists. |
| Node runs TypeScript directly; only `ws` and the Anthropic SDK at run time | Fewer moving parts. Needs Node 22.18+. |
| npm scripts call tools by path | The `&` in this folder's name breaks npm's usual Windows shortcuts. |
| Portable Node in `.tools/` | Node was not installed, and system-wide changes were out of scope. Not in Git. |
| No accounts; a random token per seat | Enough for private rooms with friends. Only its hash is stored. |
| Question library belongs to a key in the browser | Private without accounts. Clearing browser data loses access, hence export. |
| Guesses typed but not locked when time runs out count, marked "not locked in time" | The specification asks for the status to be clear; discarding them felt unfair. |
| A round with no guesses is void | Nobody can win, and betting would be meaningless. |
| Offline players are not waited for after 45 s; host moves on after 30 s | Keeps the game moving without punishing brief drops. |
| If the setter goes offline while choosing, the host may use a bank question | Nobody sees its answer, and the setter still sits out. |
| Late joiners watch until the next game | Keeps the fixed rotation fair. |
| Third question mode, "Setter chooses" | Small addition: allows AI and custom in one game. |
| AI answers flagged ambiguous or low-confidence are rejected | The model is asked to rate itself; the setter still reviews every question. |
| Anthropic refusal fallback on for current Claude models only | Recommended for these models; others would reject the setting. A refusal that remains still falls back to the bank. |
| `start.cmd` sets `NODE_USE_ENV_PROXY=1` when `HTTPS_PROXY` is set | Node ignores proxy variables otherwise, so AI calls failed behind a company proxy. Node versions without the feature ignore the variable. |
| AI key asked for by `render.yaml` with `sync: false` | Render prompts for it once and stores it; the repository never holds it. |
