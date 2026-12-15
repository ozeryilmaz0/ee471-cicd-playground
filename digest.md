# Tech digest (Task 3)

OpenClaw automation that sends me an evening digest of new things in my areas of interest.

| Setting | Value |
|---------|-------|
| Job name | `Tech digest` |
| Job id | `0477d7dd-7616-4583-82ce-6cb7ae63ead6` |
| Schedule | `0 20 * * *` (every day 20:00), `--exact` |
| Time zone | `Europe/Istanbul` |
| Session | `isolated` (fresh session for every run) |
| Agent | `main` |
| Tools | `web_fetch` only |
| Delivery | `announce` to Telegram, my DM (`--channel telegram --to <TELEGRAM_ALLOWED_USER_ID>`) |
| Timeout | 900 s |
| Interests | AI agents, embedded systems, robotics, developer tools |
| Sources | Hacker News (Algolia front page API), GitHub Trending (daily), arXiv cs.AI RSS, Hackaday RSS |
| Format | 5-8 items grouped by category; title, link, one-sentence summary, why it matters to me, source |

## Prompt iteration

**After the first run I changed the skip rules because the v1 digest listed "Decepticon",
an autonomous hacking agent from GitHub Trending, under AI agents: it matched the keyword but
offensive-security tools are not what I want to read about. v2 adds a concrete rule that skips
offensive-security tools and hacking agents (red-team, exploit or pentest frameworks).** In the
second run the item was gone and its slot went to an arXiv paper on agents learning from
production failures.

```diff
 - an empty listicle ("Top 10 ...", "Best tools for ...") without real technical content.
+- an offensive-security tool or hacking agent (red-team, exploit or pentest frameworks such as
+  "autonomous hacking agents"): these are outside my interests even when they use AI agents.
```

## Create / switch prompt version / test

```bash
openclaw cron add --name "Tech digest" --agent main \
  --cron "0 20 * * *" --tz Europe/Istanbul --exact --session isolated \
  --timeout-seconds 900 --tools web_fetch \
  --announce --channel telegram --to "<TELEGRAM_ALLOWED_USER_ID>" \
  --message "$(cat digest_v2.txt)"
openclaw cron edit 0477d7dd-7616-4583-82ce-6cb7ae63ead6 --message "$(cat digest_v2.txt)"
openclaw cron run 0477d7dd-7616-4583-82ce-6cb7ae63ead6
```

## Prompt (v2)

```text
You are writing my evening tech digest. Work alone; do not ask me questions.

My interests: AI agents, embedded systems, robotics, developer tools.

Sources (fetch each one with web_fetch; no API keys needed):
1. Hacker News front page: https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40
2. GitHub Trending (today): https://github.com/trending?since=daily
3. arXiv cs.AI new papers (RSS): https://rss.arxiv.org/rss/cs.AI
4. Hackaday blog (RSS): https://hackaday.com/blog/feed/

Only use items from the last 24 hours (GitHub Trending: today's list).

Skip rules - leave an item out if it is:
- a duplicate of another item (same story or project from a different source: keep one),
- a press release or a product/marketing announcement,
- generic AI hype (funding rounds, "AI will change everything" opinion, CEO quotes),
- an empty listicle ("Top 10 ...", "Best tools for ...") without real technical content.
- an offensive-security tool or hacking agent (red-team, exploit or pentest frameworks such as
  "autonomous hacking agents"): these are outside my interests even when they use AI agents.

Pick 5 to 8 items that match my interests. Group them by category, using these
headings in this order and leaving out empty ones:
AI agents / Embedded systems / Robotics / Developer tools

Format for each item (plain text, no tables):
- <Title>
  <link>
  Summary: <one sentence>
  Why it matters to me: <one sentence tied to my interests>
  Source: <Hacker News | GitHub Trending | arXiv cs.AI | Hackaday>

Start with one line: "Tech digest - <weekday, DD Month YYYY>". Keep it under 450 words.
Tone: concise and technical, no hype. If a source fails, continue with the others and
add a last line "Note: <source> was unavailable."
```
