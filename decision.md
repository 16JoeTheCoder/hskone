# Decisions

- Static site, no build step. Single index.html with inline CSS and JS, so it is easy to edit.
- Installable PWA: manifest.webmanifest, sw.js (cache-first, offline), icon.svg.
- Hosting target: GitHub Pages (free). No Cloudflare or Firebase needed for this app.
- Card flow: tap cycles word, then pinyin + meaning, then example, then back to word.
- Grading: Got it / Missed always available. Missed cards return later in the batch.
- Sequence: P1 (teacher's "Use" shortlist, 56 cards) must be learned before P2 unlocks.
- Progress stored in localStorage on the device only. Reset all progress clears it.
- Example sentences were rewritten to simple HSK1 grammar. They are unverified by a teacher.
- Hosting: Cloudflare Workers with Static Assets at hskone.josefyang.com (Cloudflare skill guidance: Workers recommended for new projects; no Wrangler config, so `cf` CLI).
- Code split: words.js (data), app.js (logic), styles.css. Dark mode and keyboard controls added.
- Stats: per-word right/wrong counts; mastery = got it while in batch. Session and all-time accuracy shown.
- Deploy waits for PR merge, per user request.
