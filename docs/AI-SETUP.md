# Turning on AI questions

Without a key the game uses its 88 built-in questions and labels them "Question bank". Nothing else changes.

**Status:** the AI code has been tested only against local stand-in servers, never against a real provider, because no key was available. Do one test game after adding a key (step 4).

## How keys stay secret

- The key lives only in the server's environment: a `.env` file on your computer, or the hosting dashboard online.
- `.env` is listed in `.gitignore` and `.dockerignore`, so Git and Docker leave it out.
- The browser never receives the key. It asks the server for a question, and the server calls the AI.
- The server never prints or logs the key. It only logs which provider is on, for example `anthropic:claude-opus-5-5`.

## Option 1: Anthropic (paid)

1. Create a key in the Claude Console at <https://platform.claude.com> (Settings → API keys). This is a separate account from claude.ai and is billed per use. Set a monthly spend limit there.
2. In the project folder, copy `.env.example` to `.env`. Never rename `.env.example` itself: it is committed.
3. Open `.env` and fill in one line:
   ```
   ANTHROPIC_API_KEY=paste-your-key-here
   ```
4. Restart the server (close the `start.cmd` window and open it again). The window should say `AI questions: anthropic:claude-opus-5-5`. Then start a game in AI mode and press **Get a question**. Under the question it should say "AI question", with no note about the question bank.

Optional settings in the same file:

| Setting | Effect |
| --- | --- |
| `AI_MODEL` | Model name. Default `claude-opus-5-5`. `claude-haiku-5-5` costs much less per question; try it and judge the question quality. |
| `AI_DAILY_LIMIT` | Most AI questions per day for the whole server (default 300). After that, the bank is used. |

Cost is a few US cents per question with the default model. This is an estimate from the request size and list prices, not a measurement. A question that fails the server's checks is asked again once, so a question can cost up to two calls. With current Claude models the server also turns on Anthropic's refusal fallback: if the model declines, another model answers within the same call.

## Option 2: another provider with a chat-completions API

Any service with an OpenAI-style `/chat/completions` endpoint and JSON output works, including free tiers:

```
AI_BASE_URL=https://provider.example/v1
AI_API_KEY=your-key
AI_MODEL=model-name
```

If `ANTHROPIC_API_KEY` is also set, Anthropic wins. Check the provider's free-tier limits and data policy yourself.

## Behind a company proxy

Node ignores `HTTPS_PROXY` unless `NODE_USE_ENV_PROXY=1` is also set in the real environment (a `.env` line is not enough). `start.cmd` sets it for you whenever `HTTPS_PROXY` is set. With `npm start` or `npm run dev`, set it yourself first:

```powershell
$env:NODE_USE_ENV_PROXY = '1'
```

## Online

Put the same variables in the hosting dashboard (Render: the service's **Environment** page; it also asks for `ANTHROPIC_API_KEY` when the blueprint is first created). Never put a key in `render.yaml`, the Dockerfile or any committed file.

## If something is wrong

- The lobby says "No AI is connected on this server": the server found no key. Check the spelling in `.env`, then restart.
- The preview says "The AI could not supply a question": the call failed, the reply failed the server's checks, or the daily limit was reached. Except for the limit, the server window shows the reason (never the key). Common causes are a wrong key, no credit, or a proxy (see above).
- If a key may have leaked, delete it in the Console at once and create a new one.
