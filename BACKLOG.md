# Family Dashboard Backlog

Running list of known issues and ideas not yet resolved. Check items off (`- [x]`) and move a short note to the bottom when done, rather than deleting the line, so there's a record.

## Open

- [ ] **Calendar "Today" view: long event titles overflow past the event box on the physical frame** (e.g. "Georgia Bulldogs vs. Texas Longhorns"), even though the same event truncates correctly with an ellipsis when viewed on GitHub Pages in a normal browser. Likely a stale-cache issue on the frame (the page only re-fetches `data/dashboard.json` every 5 minutes; it never re-fetches `index.html`/CSS/JS until the tab itself reloads), rather than a code bug — first troubleshooting step is a hard reload on the frame (WebView Browser Tester menu → Clear cache → Destroy and create webview → re-navigate) to confirm whether it's actually fixed by fresh code. If it still overflows after a confirmed-fresh load, that points to a genuine rendering difference in the frame's WebView engine and needs further investigation. Some defensive CSS hardening (explicit `min-width: 0` / `max-width: 100%` on `.ev-title`/`.ev-meta` in `css/views/calendar.css`) was already added as a safety net, but did not reproduce/fix the issue in testing, so the root cause is still open.

## Done

(none yet)
