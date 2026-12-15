# Morning briefing (Task 2)

OpenClaw automation that sends me a short AI news briefing on Telegram every weekday morning.

| Setting | Value |
|---------|-------|
| Job name | `Morning briefing` |
| Job id | `2e6d4d24-8671-4225-adbe-4acbe2a020c1` |
| Schedule | `0 8 * * 1-5` (Monday-Friday 08:00), `--exact` (no stagger) |
| Time zone | `Europe/Istanbul` |
| Session | `isolated` (fresh session and transcript for every run) |
| Agent | `main` |
| Tools | `web_fetch` only (key-free: Google News RSS + Hacker News Algolia API) |
| Delivery | `announce` to Telegram, my DM (`--channel telegram --to <TELEGRAM_ALLOWED_USER_ID>`) |
| Timeout | 600 s |
| Model | agent default `openrouter/meta/muse-ember-1.1:free` (+ free fallbacks) |

The same briefing rules are also in the workspace `AGENTS.md` (see `agent/AGENTS.md`), but
the job prompt below is self-contained.

## Create / test

```bash
openclaw cron add --name "Morning briefing" --agent main \
  --cron "0 8 * * 1-5" --tz Europe/Istanbul --exact --session isolated \
  --timeout-seconds 600 --tools web_fetch \
  --announce --channel telegram --to "<TELEGRAM_ALLOWED_USER_ID>" \
  --message "$(cat briefing_prompt.txt)"
openclaw cron run 2e6d4d24-8671-4225-adbe-4acbe2a020c1     # manual trigger
openclaw cron runs 2e6d4d24-8671-4225-adbe-4acbe2a020c1    # run history + delivery status
```

## Prompt

```text
Write my weekday morning briefing. Work alone; do not ask me questions.

Topic: AI agents and open-source LLMs.
Time window: only stories published in the last 24 hours.

Sources (fetch with web_fetch; no API keys needed):
1. Google News RSS search: https://news.google.com/rss/search?q=%22AI+agents%22+OR+%22open-source+LLM%22+when:1d&hl=en-US&gl=US&ceid=US:en
2. Hacker News (Algolia), newest stories first: https://hn.algolia.com/api/v1/search_by_date?query=AI%20agents&tags=story&numericFilters=points%3E20
   (use only hits whose created_at is within the last 24 hours)

Pick the 3 most important, distinct stories. Skip duplicates of the same news, press
releases and pure product ads.

Output exactly this format, plain text, no tables, under 200 words:

Good morning! AI agents & open-source LLMs - <weekday, DD Month YYYY>

1. <Title> (<publisher>)
<link>
<Two-sentence summary: what happened, and why it matters.>

2. <Title> (<publisher>)
<link>
<Two-sentence summary.>

3. <Title> (<publisher>)
<link>
<Two-sentence summary.>

Tone: friendly, neutral and concise; no hype words. If a source fails, use the other one
and add a last line "Note: <source> was unavailable."
```
