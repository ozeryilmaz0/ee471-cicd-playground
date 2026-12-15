# OpenClaw agent (EE471 Week 12)

A personal OpenClaw agent that runs in Docker, talks to me on Telegram, sends a morning
briefing and an evening tech digest, and works on this repository as a junior developer
(branch, code, tests, pre-commit, Conventional Commit, push, pull request).

## Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Official `ghcr.io/openclaw/openclaw:latest` + `git`, `gh`, Python venv with `requirements.txt`, `ruff`, `pre-commit`, `pytest` (on `PATH` also in login shells via `/etc/profile.d`); `TZ=Europe/Istanbul`; git identity `ee471-junior-agent`; `gh` as git credential helper. |
| `docker-compose.yml` | Gateway service (`restart: unless-stopped`, Control UI on `127.0.0.1:18789` only) and a one-off `openclaw-cli` service. |
| `.dockerignore` | Build context contains only `repo/requirements.txt` and `repo/.pre-commit-config.yaml`. |
| `.env.example` | Empty template of the required environment variables. |
| `openclaw.sanitized.json5` | The OpenClaw config without secrets (model, Telegram allow-list, tool policy). |
| `exec-approvals.json5` | Host exec approvals: the safe-command allowlist. |
| `AGENTS.md` | Copy of the agent workspace instructions (junior developer workflow, morning briefing). |

The job prompts and settings are documented in [`../briefing.md`](../briefing.md) and
[`../digest.md`](../digest.md).

## Setup

The live setup lives **outside any git repository**:

```
agent-sandbox/
  .env                 secrets (never committed)
  Dockerfile, docker-compose.yml, .dockerignore   (copied from this folder)
  state/               OpenClaw state/config  -> /home/node/.openclaw
  repo/                separate clone of ee471-cicd-playground -> /workspace/ee471-cicd-playground
```

```powershell
git clone https://github.com/ozeryilmaz0/ee471-cicd-playground.git repo
copy .env.example .env   # fill in the values
docker compose build
# Headless onboarding: OpenRouter key and Gateway token stay as env references.
docker compose run -T --rm --no-deps --entrypoint node openclaw-gateway dist/index.js onboard `
  --non-interactive --accept-risk --skip-health --mode local --auth-choice openrouter-api-key `
  --secret-input-mode ref --gateway-auth token --gateway-token-ref-env OPENCLAW_GATEWAY_TOKEN `
  --gateway-bind lan --skip-channels --no-install-daemon --skip-search --skip-skills --skip-hooks `
  --skip-ui --workspace /workspace/ee471-cicd-playground
# Telegram: the token is read from TELEGRAM_BOT_TOKEN, not copied into the config.
docker compose run -T --rm --no-deps --entrypoint node openclaw-gateway dist/index.js channels add --channel telegram --use-env
# Apply openclaw.sanitized.json5 values with "config set". Apply the approvals file while the
# Gateway is stopped (the Gateway RPC of 2026.12.12 rejects allowAlways):
#   docker compose run -T --rm --no-deps --entrypoint node openclaw-gateway dist/index.js approvals set --stdin < exec-approvals.json5
docker compose up -d openclaw-gateway
docker compose exec openclaw-gateway openclaw models status
```

On Docker Desktop for Windows the bind mounts are created as `root` with mode 777; run
once `chown -R 1000:1000` and `chmod 700` on the state folder as root inside the container,
otherwise OpenClaw refuses to write its logs into a world-writable directory.

Model: `openrouter/meta/muse-ember-1.1:free` (free, good tool calling) with fallbacks
`openrouter/nvidia/nemotron-3.5-super-vl:free` and `openrouter/z-ai/glm-5.3:free`.

## Security measures

- **Docker sandbox:** the Gateway and every command the agent runs live in the container.
  Only two host folders are mounted: `state/` and the separate repository clone `repo/`.
  No home folder, no browser profiles, no Docker socket. `cap_drop: NET_RAW, NET_ADMIN`,
  `no-new-privileges`, runs as the non-root `node` user.
- **Secrets only in `.env`:** loaded with `env_file`; the config stores env references only.
  `.env` is outside the repository and listed in `.gitignore`.
- **Least-privilege GitHub token:** fine-grained token for this repository only
  (Contents R/W, Pull requests R/W). The `main` ruleset rejects direct pushes, so the
  agent can only propose changes through pull requests that I review and merge.
- **Telegram allow-list:** `dmPolicy: "allowlist"` with my numeric user id in `allowFrom`;
  everyone else is ignored. Group messages are off (`groupPolicy: "disabled"`).
- **Exec approvals:** `tools.exec.mode: "ask"` + the allowlist in `exec-approvals.json5`.
  Safe commands run without asking: `git status/diff/log/branch/checkout/switch/add/commit/
  show/fetch/pull/restore`, `ruff`, `pre-commit run`, `python manage.py test|check`,
  `pytest` (also by their `/opt/venv/bin/...` paths), read-only `gh pr view/list/checks/diff`, `ls`, `cat`, `head`, `tail`, `grep`,
  `wc`, `pwd`, `date` (file helpers cannot read `/proc`, `/etc`, `/run`, the home folder or
  `..`). Everything else - including **`git push`** and **`gh pr create/edit`** - sends an
  approval request to my Telegram DM (`channels.telegram.execApprovals`, approver = my id).
  Only "Allow once" / "Deny" are offered (`allowAlways: false`); with no answer the
  request is denied (`askFallback: "deny"`). `strictInlineEval` forces approval for
  `python -c`, `node -e`, `find -exec` and similar.
- **Workspace boundary:** new sessions use permission mode `guarded` ("Ask me"): file tools
  read and write only inside the repository workspace.
- **Tool policy:** `coding` profile, with `gateway` (self-reconfiguration), `browser`,
  `secrets`, `code_execution` and the GitHub publishing tools denied. The scheduled jobs
  may only use `web_fetch`.
- **No third-party skills:** no ClawHub or plugin installs; web search uses key-free
  `web_fetch` on RSS feeds and public APIs.
- OpenClaw's own Docker sandbox backend would need the Docker socket inside the container
  (host root access), so it is intentionally not used; the container itself is the sandbox.

## Useful commands

```powershell
docker compose exec openclaw-gateway openclaw cron list
docker compose exec openclaw-gateway openclaw cron run <job-id>
docker compose exec openclaw-gateway openclaw cron runs <job-id>
docker compose exec openclaw-gateway openclaw approvals get
docker compose exec openclaw-gateway openclaw config get channels.telegram.allowFrom
docker compose logs -f openclaw-gateway
```
