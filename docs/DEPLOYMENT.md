# Deploying Taorai

Taorai is one Node.js process that serves the page, the game socket and the database. Run **one instance only**: rooms live in its memory.

**What has been verified (12 December 2026):** nothing has been deployed online. Docker is not installed on the development machine, so `docker build` has never run. Instead the image was rebuilt by hand: the same files the Dockerfile copies (`package.json`, production-only `node_modules`, `server`, `shared`, `dist`), the same environment (`NODE_ENV=production`, `DB_PATH` on a separate folder) and Node 24. That copy served the page, answered `/healthz`, passed the Dockerfile's own `HEALTHCHECK` command, created a room over the game socket and wrote its database to `DB_PATH`. Build the real image once before relying on it.

## Free: Render

1. Put this folder in a GitHub repository (`.gitignore` already excludes secrets and data).
2. In Render choose **New → Blueprint** and pick the repository. `render.yaml` does the rest.
3. Render asks for `ANTHROPIC_API_KEY`. Paste a key to turn on AI questions, or leave it empty. Other AI variables from `.env.example` go under **Environment**. See [AI-SETUP.md](AI-SETUP.md).
4. When it is live, open `https://<name>.onrender.com/healthz`; it should show `{"ok":true,...}`. Then play one game with three devices.

Render supplies `PORT` itself and the server uses it. Creating the Render account and the GitHub repository is up to you; check Render's current free-plan terms when you do.

Limits of the free plan ([source](https://render.com/docs/free), checked 11 December 2026):

- It sleeps after 15 minutes without traffic and takes about a minute to wake. Game messages count as traffic, so it stays awake during play.
- 750 hours a month per workspace.
- **Files do not survive a sleep, restart or redeploy.** Rooms and saved questions are lost then. Players should export their question lists. To keep them, use a paid plan with a disk mounted at `/data`, or your own server.

## Anywhere with Docker

```
docker build -t taorai .
docker run -d --restart unless-stopped -p 8787:8787 -v taorai-data:/data taorai
```

Put an HTTPS proxy (Caddy, nginx, Cloudflare Tunnel) in front. It must pass WebSockets and keep the original `Host` header. Set `TRUST_PROXY=1` so limits apply per player rather than per proxy; never set it without a proxy.

## Settings

All are listed in `.env.example`. Keys stay on the server and are never sent to browsers. Set them in the host's dashboard or with `docker run -e`; never bake a `.env` into an image (`.dockerignore` already leaves it out).

## AI cost

- Anthropic bills per question. Change the model with `AI_MODEL`.
- A free tier from another provider works if it offers a chat-completions API with JSON output. Set `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY`; check that provider's current limits.
- `AI_DAILY_LIMIT` (300) caps questions per day. A question that fails its checks is retried once, so the number of calls can be higher, up to double (plus one network retry each with Anthropic).

## When rooms disappear

| Situation | Removed after |
| --- | --- |
| Nobody connected | 2 hours (`ROOM_EMPTY_MINUTES`) |
| Connected, but nobody does anything | 12 hours (`ROOM_IDLE_HOURS`) |
| Everyone has left | at once |

A normal restart keeps rooms if the disk survives. Back up by copying the database file while the server is stopped.
