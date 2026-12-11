# Deploying Taorai

Taorai is one Node.js process that serves the page, the game socket and the database. Run **one instance only**: rooms live in its memory. Nothing has been deployed yet, and the Dockerfile has not been built, because Docker is not installed on the development machine.

## Free: Render

1. Put this folder in a GitHub repository (`.gitignore` already excludes secrets and data).
2. In Render choose **New → Blueprint** and pick the repository. `render.yaml` does the rest.
3. Optional: add the AI variables from `.env.example` under **Environment**.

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

All are listed in `.env.example`. Keys stay on the server and are never sent to browsers.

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
