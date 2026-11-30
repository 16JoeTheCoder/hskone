# Setup and Deployment

Static HSK1 flashcard app. No build step. Files: index.html, styles.css, words.js (card data), app.js (logic), sw.js (offline cache), manifest.webmanifest, icon.svg.

## Local preview
From this folder: `python3 -m http.server 8000`, then open http://localhost:8000
The service worker only registers on https or localhost.

## Production target
- URL: https://hskone.josefyang.com
- Zone: josefyang.com (Cloudflare)
- Hosting: Cloudflare Workers with Static Assets (the recommended option for new projects).
- No Wrangler config file. Use the `cf` CLI (cf-cli skill) for the project.

## Agentic deployment: Cloudflare (primary)
Deployment agent holds the Cloudflare API token (can do everything on the account).
1. Confirm the account and zone (josefyang.com) before any command.
2. Create or update Worker `hskone` serving this folder as static assets (entry: index.html). Use `cf cli search "static assets"` for the exact command.
3. Attach custom domain `hskone.josefyang.com` to the Worker. Confirm DNS record is proxied.
4. Verify: `curl -sI https://hskone.josefyang.com` returns 200, and `manifest.webmanifest` is served with a manifest content type.
5. After each deploy, bump `CACHE` in sw.js (e.g. `hskone-v2` to `hskone-v3`) so phones pick up changes.

## Agentic deployment: Firebase (alternative, not used)
- Before any Firebase command, state the account and project being assumed.
- Hosting only: `firebase deploy --only hosting` with `public` set to `.`.
- Requires a token or service account for non-interactive deploys.

## Editing cards
All cards are in `words.js`. Fields: h (hanzi), p (pinyin), m (meaning), b (batch 1 or 2), c (category), z (example Chinese), y (example pinyin), e (example English). Batch 1 unlocks batch 2 when fully mastered.

## Features
- Tap, Space, ↑/↓ advance the card stage: word, then pinyin and meaning, then example, then back.
- → or 1 marks Got it. ← or 2 marks Missed.
- Dark mode toggle (remembers choice; defaults to system setting).
- Stats: mastery bar, accuracy, session results, streaks, batch progress, trouble words.
- Progress is saved in the browser only (localStorage). It does not sync across devices.
