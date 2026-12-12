# Frame Notes

This is the detailed engineering journal for the family dashboard project — the "why" and
"how" behind things, not just the punch-list in `BACKLOG.md`. Claude: **append a dated entry
to the Session Log below at the end of every working session**, before any conversation
summarization happens, so details don't get lost. Keep the "Current State" section above it
updated too when something in it changes (a URL, an ID, an architectural fact).

Write entries for a reader who has no memory of the conversation — include exact URLs, IDs,
file paths, and *why* something was done, not just what.

---

## Current State / Key Facts

### What this is
A kiosk dashboard for the family, displayed on a rooted Walmart Onn photo frame. Static site,
hosted on GitHub Pages, repo `kenai2020/family-dashboard`, live at
`https://kenai2020.github.io/family-dashboard/`. Based on Wes Bos's "photo-frame-dashboard"
(see `LICENSE-upstream-wesbos.md`).

Family members: Thomas ("Daddy", id `thomas`), Heather (`heather`), Kayla (`kayla`), Kort (`kort`).
Household Gmail: `moosemagnoliabrown@gmail.com` (owns the Calendar, Sheet, and Apps Script).
Email aliases feeding the dashboard: `+frame@gmail.com` (photos), `+recipe@gmail.com` (recipes).

### Physical frame
- **Corrected 2026-12-10 — the entry that used to be here (below) was wrong.** It said the
  dashboard was displayed via "WebView Browser Tester," a browser app, with fullscreen handled
  by a JS tap-trigger. That is not how it actually works, and chasing that wrong model wasted a
  whole troubleshooting session. See "How the frame actually boots / displays the dashboard"
  immediately below for the real, now-confirmed-working mechanism, and "Known open
  issues → Placeholder/demo content after power loss" further down for the exact recovery
  steps. The one true thing in the old entry: `manifest.json`'s `"display": "fullscreen"` really
  is what makes the dashboard render with no browser chrome — it's just triggered by Android
  treating the installed dashboard as a selectable **Home app**, not by a browser's own
  fullscreen API.
- USB/ADB is set up on the user's Windows laptop (`adb version` 1.0.41 confirmed working) for
  any future sideloading needs. The frame's single USB-C port is normally used for wall power —
  unplug from the wall and connect to the laptop when ADB access is needed. **Caveat found
  2026-12-10: the laptop has since failed to recognize the frame over USB at least once** —
  don't assume ADB access will just work; have an on-device-only fallback in mind too (see
  below — the actual fix that day didn't end up needing ADB at all).
- Real screen width is **1280px**. Always test UI changes at this width, not just a normal
  browser window — things that look fine at 800px can run off the edge at 1280 in ways that
  still look "fine" at narrower widths tested casually. (Bit us on 2026-12-05 adding stores.)

### How the frame actually boots / displays the dashboard (confirmed 2026-12-10)
At some point during original setup, the dashboard was installed as a proper Android app via
a Chromium-based browser's "Add to Home Screen" feature (almost certainly Firefox, since
Firefox is the other option that shows up alongside it — see below). Because
`manifest.json` has `"name": "Home HQ"` and `"display": "fullscreen"`, this created an
installed, selectable entry named **"Home HQ"** that Android is willing to treat as a
replacement **Home app** (what launches as the "desktop"/launcher, instead of a normal app
icon) — and because it's installed this way rather than sitting in a browser tab, it renders
genuinely fullscreen with zero browser chrome (no address bar, no tabs), honoring
`manifest.json`'s fullscreen setting natively. This is the real reason the dashboard has ever
looked "kiosk-like" on this device — **not** a JS `requestFullscreen()` tap-trigger in a
regular browser tab (that trigger does still exist in `js/main.js` as a harmless no-op bonus,
but it does nothing in a plain WebView/browser context, which is why tapping the screen
appeared to do literally nothing during the 2026-12-10 troubleshooting).

The frame has (at least) **three apps registered as selectable Home apps**:
- **Home HQ** — the actual family dashboard. This is the one we want selected.
- **Frameo** — a commercial digital-photo-frame app, almost certainly the Onn frame's
  stock/built-in software. This is what's responsible for the generic placeholder/demo
  photos content seen when the frame "reverts" — Frameo becoming the active Home app again is
  the whole bug.
- **Firefox Home** — Firefox's own optional home-screen replacement feature. Not used
  deliberately; just happens to be installed/available as a side effect of Firefox being the
  browser used to install Home HQ. Leave it alone.

**The bug, in one sentence:** something about a full power loss (unplugging the frame, as
opposed to e.g. the page's own 3am reload) sometimes resets Android's "Default home app"
choice away from Home HQ back to Frameo, and the frame boots back into Frameo's placeholder
content instead of the dashboard.

**The fix (confirmed working 2026-12-10, no ADB/laptop needed):**
1. Power the frame off and back on (unplug/replug) if it isn't already showing the wrong
   content.
2. If Frameo is the active Home app, it shows its own first-run/onboarding screen on boot: a
   countdown ("Opening the Dashboard in Xs") pointing at a generic demo URL,
   `https://home-dashboard.webos.workers.dev/` (this is *not* our dashboard — letting the
   countdown run, or tapping "Open dashboard now," lands on a generic undecorated demo, the
   same underlying Wes Bos template ours is forked from, just without any of the family's
   data wired in). This screen also offers a few buttons: "Open dashboard now," "Android
   settings," "Wifi settings," "Firefox." **Tap "Android settings"** — don't let the countdown
   finish and don't tap "Firefox" (that attempted to open the Firefox app directly and froze
   the frame solid, requiring another full power cycle to recover from — avoid it).
3. In Android Settings: **Apps → Default apps → Home app**.
4. Select **"Home HQ"** from the list (alongside Frameo and Firefox Home). This takes effect
   immediately — the frame switches straight to the real dashboard, fullscreen, no further
   reboot needed.
- If a future power loss causes the same thing again, this is now a known ~2-minute fix. If it
  starts happening often enough to be annoying, it may be worth investigating *why* Android's
  default-home-app selection isn't sticking through a power cycle (a rooted-device quirk? a
  Frameo update re-asserting itself as default? worth a web search on "Android default home app
  reset after reboot" if it recurs) rather than just re-doing this fix forever.

### Home HQ's built-in admin menu (found 2026-12-10)
**A two-finger long-hold anywhere on the dashboard brings up a native menu** (not a web page
element — this is part of whatever wraps the dashboard as an installed app) titled "Home HQ"
with five options:
- **Open launcher** — presumably invokes Android's own launcher/app-picker directly. Not yet
  tested as a recovery path for the Frameo-takeover issue above (and it may not even help with
  that specific problem, since this menu is almost certainly only reachable while Home HQ is
  already the foreground app — if Frameo has already taken over, Home HQ isn't on screen to
  long-press in the first place). Worth testing what this actually does next time someone's at
  the frame with nothing urgent broken.
- **Android settings** / **Wifi settings** — direct shortcuts into OS settings, same
  destination as the "Android settings" button on Frameo's own onboarding screen.
- **Reload dashboard** — almost certainly triggers the same `location.reload()` used by the
  3am auto-reload in `js/app.js` (see below), but on demand. Useful for forcing a fresh code
  deploy to actually reach the frame without waiting for 3am or power-cycling it.
- **Sleep now** — this is `App.sleepNow()` from `js/sleep.js`, previously documented as only
  reachable via a 900ms long-press on the rail clock (`App.hold(App.$('#railClock'), 900, ...)`)
  — so there are now two independent ways to trigger it.

This confirms the dashboard is wrapped by *something* more deliberate than a bare "Add to Home
Screen" WebAPK — a plain installed PWA wouldn't have a custom native gesture menu like this.
Exactly what that wrapper is (a kiosk-browser APK configured with this URL + a custom menu, as
opposed to a stock Android WebAPK) isn't nailed down yet; if it ever needs changing, that's the
thing to go hunting for the name/settings of, not a generic browser.

### Open question: does the frame reboot nightly, and is that why Frameo takes back over?
Raised 2026-12-10, not yet resolved. The user has observed the frame landing back on Frameo's
placeholder content specifically **most/every morning around 2-3am**, which is suspicious
timing — but don't conflate this with our own `RELOAD_HOUR = 3` daily page reload (below): that
is a plain in-page `location.reload()`, with no OS-level effect, and shouldn't by itself be
able to change Android's default-home-app setting. If the frame really is reverting on a
schedule rather than just "sometimes after power loss," the more likely explanation is a
genuine Android **device reboot** at that hour (from a separate, not-yet-found cause — e.g. a
vendor/kiosk-mode scheduled restart, or Frameo re-asserting default-launcher status via its own
background logic), not our code.
- Checked 2026-12-10: Settings → About tablet has no visible uptime/last-boot-time field, and
  the laptop wasn't recognizing the frame over USB at the time, so `adb shell uptime` (which
  would give a definitive answer) couldn't be tried either. Genuinely unresolved.
- **Next time this comes up**, the fastest ways to actually settle it, in order of ease:
  1. If ADB is working, `adb shell uptime` — directly answers "has this rebooted recently."
  2. Check Settings for anything like "Scheduled power on/off," "Auto restart," or similar
     (common on kiosk/signage-oriented Android devices/launchers) — not checked yet as of
     2026-12-10.
  3. Simple empirical tracking: check the frame first thing each morning for several days in a
     row and note Home HQ vs. Frameo — if it's landing on Frameo *every single morning*, a
     schedule is far more likely than "occasionally after an unrelated event."
- If a real nightly OS reboot *is* found and traced back to something we control (e.g. a kiosk
  setting that was enabled during original rooting/setup), it's probably safe to just turn it
  off — our own `RELOAD_HOUR = 3` reload already covers "make sure fresh code reaches the
  frame daily" on its own, so a separate full device reboot isn't actually buying us anything,
  only risking this exact Frameo-takeover side effect.

### Planned fix: disable Frameo so it can't be re-selected at all (not yet done)
Raised 2026-12-11. Rather than continuing to manually re-select "Home HQ" after every
reversion, the cleaner fix is to **remove Frameo as a candidate entirely** — if it can't be
launched as a Home app at all, there's nothing for Android to fall back to, and the whole bug
class (whatever is actually causing the default-home-app reset) becomes moot rather than
something to notice-and-fix after the fact.
- Since the frame is rooted and ADB is already set up on the user's Windows laptop, the plan is
  a one-time command: `adb shell pm disable-user --user 0 <frameo-package-name>`.
  `disable-user` rather than `uninstall` so it's reversible if Frameo ever turns out to be
  wanted again.
- **Blocked on, as of 2026-12-11:**
  1. **Confirming Frameo isn't actually used for anything** (e.g. receiving photos from family
     members via the Frameo app/service) — asked the user directly, they didn't answer this
     yet (asked to log the plan instead). Don't actually run the disable command until this is
     confirmed — disabling it blind risks losing a feature someone's relying on, for a problem
     that's merely annoying, not urgent.
  2. **ADB access** — the frame needs to be connected to the Windows laptop and recognized
     again (last known state 2026-12-10: the laptop had stopped recognizing it over USB).
  3. **Frameo's exact package name** isn't recorded yet — find it first via
     `adb shell pm list packages | grep -i frame` (or similar) once ADB is working, before
     running the disable command.
- **Fallback option if Frameo needs to stay installed/usable**: a boot-time script that
  force-reasserts Home HQ as the default home app on every boot, e.g. via
  `pm set-home-activity <Home HQ package>/<activity>` or (newer Android)
  `cmd role add-role-holder android.app.role.HOME <Home HQ package>`, run automatically after
  boot completes (how exactly depends on the root method used on this device — not yet
  confirmed, e.g. Magisk vs. something else — would need checking at the same time). More
  moving parts than just disabling Frameo, so only worth doing if Frameo turns out to be needed.
- See `BACKLOG.md` for the tracked open item.

### Caching — the single most important gotcha in this repo
- **The frame's page almost never reloads itself.** `real-data.js`'s 5-minute timer only
  re-fetches `data/dashboard.json` (which has its own automatic cache-bust via a `?t=timestamp`
  param) over the *already-running* page. It never re-fetches `index.html`/JS/CSS. A daily
  forced reload happens at `RELOAD_HOUR = 3` (3am) as the only automatic safety net.
- This means: a pushed **code** fix sits completely unused on the physical frame until the page
  actually reloads — restart, power cycle, the 3am reload, or someone manually refreshing it.
  When debugging "it works on GitHub Pages but not on the frame," stale code is the first
  suspect, not a logic bug.
- `js/main.js` has a `CB` cache-buster string (e.g. `'v=51'`), appended as `?v=NN` to every
  dynamically-imported script (`js/main.js`'s own `<script>` tag in `index.html` too). **Bump
  this number any time you change a `.js` file**, and update both places (main.js's own
  declaration and the `<script src="js/main.js?v=NN">` tag in index.html).
- **CSS files are NOT cache-busted** (`<link>` tags in `index.html` have no `?v=` param). This
  is a pre-existing gap, not yet fixed — if a CSS change ever seems to not be taking effect
  even after confirming fresh JS, this is why. Worth fixing properly if it ever causes a
  real problem.

### Google Sheet + Apps Script bridge
Static GitHub Pages sites can't hold credentials or write to the repo directly, so the site
POSTs (via `fetch(url, {mode:'no-cors', ...})`, fire-and-forget) to a Google Apps Script Web
App, which appends rows to tabs in this Sheet. Separate scheduled tasks poll `GET` endpoints
on the same Web App and apply the changes to the actual repo.

- **Google Sheet**: `1FkLOPyw4OAT33sqibm-LzCMM-3SyHZl2APOoUpuDIhc` ("Family Dashboard - Grocery
  Sync"). Tabs: `Sheet1` (groceries: uuid, item, timestamp, status), `PhotoDeletes`,
  `PhotoEdits`, `Recipes`, and a `Legend` tab documenting allowed recipe-tag values.
- **Apps Script Web App URL (current, live as of 2026-12-05)**:
  `https://script.google.com/macros/s/AKfycbyEv82GfoU9EF2YizTOSUebscfLpj-jKB0EhZOX8Fo8ukskNtyaQCRN_mToQ5vy6jio/exec`
  This is a standalone script project (not bound to the spreadsheet), so it uses
  `SpreadsheetApp.openById(...)`, not `getActiveSpreadsheet()`.
- **This URL is hardcoded in FOUR separate places that do not auto-sync with each other** —
  if the deployment is ever recreated (new URL), all four must be updated by hand:
  1. `js/app.js` — `WEBAPP_URL` const (grocery sync)
  2. `gallery.html` — `DEFAULT_WEBAPP_URL` const (photo delete/edit). Note: if anyone ever used
     the gallery's manual "paste a URL" prompt, that saves an override into that browser's
     `localStorage['gallery_webapp_url']`, which wins over the new default — clear it via
     `localStorage.removeItem('gallery_webapp_url')` in that browser's console if gallery
     actions misbehave after a URL change.
  3. Two scheduled tasks' prompts (`trig_012GS2e8tPChvkm3JLVdCpfM`, `trig_017ntJYoZqMyhJKQVvNViGkm`
     — see below)
  4. **The user's iOS Shortcut** — a manually-typed URL in its "Get Contents of URL" action.
     This is the one most likely to get missed, since it lives entirely on the user's phone,
     outside anything Claude can see or push to.
- **Apps Script deployment gotchas** (learned the hard way, 2026-12-05):
  - Editing/saving script code does **not** update what the live `/exec` URL serves —
    deployments are frozen snapshots. Must go Deploy → Manage deployments → edit (pencil) →
    Version → "New version" → Deploy.
  - A deployment can return **"Sorry, unable to open the file at this time"** for anonymous
    (non-owner) visitors while appearing to work perfectly when the owner tests it signed in —
    because the dashboard's `fetch()` calls use `mode: 'no-cors'`, which turns any response
    (including that error page) into an opaque "success" the JS can never actually inspect.
    This silently broke grocery sync for a long stretch without any visible error anywhere.
    **If a Sheet queue mysteriously stays empty despite the website code looking correct,
    test the `/exec?action=...` URL yourself from a browser with no Google session (or
    Incognito) — don't trust a signed-in test.**
  - If a deployment is broken, don't try to fix it in place — delete and recreate a brand
    new deployment from scratch. Matching deployment IDs across several archived/broken
    deployments in the UI (they're all truncated the same way) is close to impossible; a
    clean new deployment removes the ambiguity entirely.

### Scheduled tasks (`mcp__claude-code-remote__*`)
As of 2026-12-06 (there may be more not re-checked recently — run `list_triggers` to confirm
the full current list):
- `trig_01P6Z6mimZdi26aevGy1UeEq` — "Sync recipe tag corrections from Sheet" (3x/day, ET)
- `trig_012GS2e8tPChvkm3JLVdCpfM` — "Clean up deleted/edited photos on family dashboard" (every 4h)
- `trig_01K6RBs9Li9Je338ShH2JLJ7` — "Check Georgia & Clemson postseason football games" (daily 8:13am ET)
- `trig_017ntJYoZqMyhJKQVvNViGkm` — "Fetch +recipe emails into family dashboard Meals tab" (hourly :44)
- `trig_01FsCxtCdQ3fkZMXdwYkR6wJ` — "Fetch +frame email photos into family dashboard" (hourly :58)
- There's also an hourly "Sync Google Calendar to family dashboard" task referenced by name
  from inside another task's prompt, not independently re-verified recently — confirm it
  still exists next time scheduled tasks are touched.

### iOS Shortcut (grocery → Reminders)
Built manually by the user on their phone; Claude cannot see or edit it directly, only give
step-by-step instructions. Current working shape (confirmed end-to-end 2026-12-05):
`Get Contents of URL (?action=groceries)` → `Get Dictionary Value` (key `items`) →
`Repeat with Each` → `Add New Reminder` (title = the `Repeat Item` magic variable, List =
"grocery") → `End Repeat`. The Apps Script's groceries endpoint returns plain strings (not
`{id, item}` objects) specifically so this Shortcut doesn't need any per-item key extraction.
Automatic triggering (a "Reminders is opened" Personal Automation, Ask Before Running off,
plus an optional daily backup) was recommended but **never explicitly confirmed as set up** —
worth checking next time groceries come up.

### Shopping tab — stores and categories (2026-12-06)
Stores, in display order: Grocery, Costco, Trader Joe's, Walmart, Other (`data/dashboard.json`
`stores` array — `id`s: `grocery`, `costco`, `trader-joes`, `walmart`, `other`). Each store has
its own category order (`catOrder[storeId]`) and its own "Usuals" quick-add tiles
(`usualsByStore[storeId]`); "All" shows the original shared `usuals` list unaffected by any of
this. Known gotcha: `js/real-data.js` builds `window.DATA` field-by-field from
`dashboard.json` rather than copying it wholesale — **any brand-new top-level key added to
dashboard.json must also be explicitly added in real-data.js, or it's silently dropped.**
(`usualsByStore` hit this exact bug on 2026-12-05.)

**Second gotcha, found 2026-12-12: catalog/usuals changes never retroactively fix items already
on the list.** The grocery list's actual items live in the frame's own `localStorage`
(`js/real-data.js`'s `GroceryList.save()`/`writeGroceries()`), completely separate from this
repo's `dashboard.json`. `js/views/shopping.js`'s `add()` first checks whether an item with that
name is *already* on the list (`find()`, by name only) — if so, it just bumps its quantity and
never re-reads the catalog, so whatever `store`/`cat` it already has stays frozen in place. This
means changing a catalog entry's default store/category (or moving an item between
`usualsByStore` lists) only affects items added *after* the change — anything already sitting on
the list keeps its old assignment forever, with no automatic migration. Bit us 2026-12-06 →
2026-12-12: fixed Diet Mt. Dew's catalog entry to default to Walmart, but it kept showing under
Other anyway, because an instance of it had been added to the list *before* the fix and was just
having its quantity bumped by every subsequent Usuals tap. **Fix for this class of problem:**
find and clear/check-off the existing stale item on the actual list once, then re-add it fresh —
there's no code bug to chase, just a one-time manual cleanup needed per affected item.

### Known open issues
- **Calendar "Today" view: long event titles overflow on the physical frame** but not on
  GitHub Pages/a normal browser. CSS hardening was added as a defensive measure but did not
  reproduce/fix it in testing — likely the stale-frame-cache issue described above, but this
  was never actually confirmed because the user held off on doing a hard reload test. Still
  open; see `BACKLOG.md`.
- **Split grocery→Reminders sync by store** (not just "grocery" for every store) — plan
  written up in `BACKLOG.md`, not started.
- **Left-rail "Countdown" button: a short tap doesn't keep the picker sheet open.** Reported
  2026-12-06. My first guess (pointerdown-opens/trailing-click-closes race) turned out to be
  wrong on closer inspection — `App.sheet`'s scrim click listener is already deliberately
  deferred via `setTimeout(..., 0)` specifically to avoid that exact race (see the comment
  above it, ~line 265 of `js/app.js`). Root cause still unknown; needs an actual on-device
  repro. See `BACKLOG.md` for the corrected note.

### Local testing workflow
`python3 -m http.server 8111` from the repo root, then headless Playwright scripts
(`/opt/npm-tools/node_modules/playwright`) in `/tmp/*.js`, screenshots read back via the `Read`
tool. The dashboard has an idle/ambient "sleep" overlay that can intercept clicks during
automated testing — `page.mouse.click(...)` once to wake it, or pass `{ force: true }` to
Playwright clicks. Use `git stash` / `git stash push -- <file>` to isolate CSS/JS testing from
unrelated local `data/dashboard.json` test-data edits.

### Git conventions
Always `git add <specific files>` (never `-A`/`.`), commit, `git pull --rebase origin main`,
then `git push origin main` — several scheduled tasks push to this repo independently, so
conflicts are expected and the rebase step matters. Commit messages end with the session's
attribution trailer (varies per session — see the system reminder at the top of the current
conversation for the exact lines to use).

---

## Session Log

### 2026-12-12 (added a Christmas countdown takeover)
- New feature request: a full-screen "days until Christmas" countdown, cute and animated,
  modeled on the existing birthday takeover (`js/birthday.js`), shown during idle moments.
- Started with a sample first: built a standalone Design-artifact mockup (five representative
  days) at the dashboard's real 1280x800 size, using the project's actual fonts and color
  tokens, so the user could react to the direction before anything touched the real repo. They
  confirmed the look.
- Two scope decisions from the user once they'd seen the sample:
  1. Only build real per-day art for **today (2026-12-12) through Christmas (2026-12-25)** — the
     days actually left this year — rather than the whole month. `js/xmas.js`'s `XMAS_DAYS`
     lookup only has those 14 entries; a date outside that range (before Dec 12 or after Dec 25,
     or outside December entirely) means the feature just does nothing. Extend the lookup for
     next December when the time comes.
  2. Keep it exactly as simple as the birthday takeover — idle-triggered, tap-to-dismiss,
     reopens next idle stretch — rather than trying to tie it into the sleep-overlay schedule
     (the original ask was "show during the daytime sleep hours," but wiring that in would have
     meant splitting `js/sleep.js`'s awake/asleep windows into a day/night distinction it doesn't
     have today). Practical effect: it shows whenever the dashboard sits idle ~45s while the
     screen is actually lit/awake — not as a replacement for the plain black "asleep" screen.
     Added a guard so it won't even try to open while the sleep overlay or a sheet is already up.
- Built `js/xmas.js`: a `XMAS_DAYS` lookup (bg color, ink color, countdown number, label, 3 icon
  keys, caption, confetti flag for day 25 only) plus a small library of ~16 inline-SVG icons
  (ornament, string lights, snowflake, gingerbread person, candy cane, icicle, stocking, knit
  hat, snowman, moon, star, tree, gift, bell, wreath, mug, book, pinecone) reused in different
  3-icon combinations across the 14 days so each day feels distinct without needing 42 wholly
  unique drawings. Added the matching CSS section to `css/base.css` right after the birthday
  takeover's. Reused the existing `.tk-confetti` class/keyframe for Christmas Day's confetti
  rather than duplicating it.
- Added a small mutual guard between `birthday.js` and `xmas.js`: both now check
  `!layer.classList.contains('is-open')` before opening, so they don't stomp on each other over
  the shared `#takeover` element on the rare day a birthday falls during December. Low-risk,
  one-line addition to `birthday.js`'s existing idle check.
- Added `App.xmasPreview()` as a manual trigger for testing (same idea as sleep.js's
  `App.sleepNow()`) — pulls up today's countdown screen on demand from the console instead of
  waiting out the idle timer.
- **QA caught real icon bugs before anything shipped**: a local Playwright script forced the
  takeover open day-by-day (monkeypatching `Date` to walk through Dec 12-25) and screenshotted
  each one. The candy cane, mitten, and wreath icons all looked wrong on the first pass (the
  mitten in particular read as a running stick figure/dinosaur, not a mitten) — redrawn, and the
  mitten/scarf pairing was replaced outright with a knit hat + snowman (simpler primitives,
  much more reliably recognizable at ~68px than the hand-drawn mitten/scarf paths were). Also
  swapped a couple of stray "--" in user-facing captions for real em dashes, matching how the
  rest of the dashboard's visible text is written (code comments still use "--", which is fine).
- Bumped the cache-buster (`CB` in `js/main.js`, matching `?v=` in `index.html`) to `v=55`.
  Committed and pushed.
- **Not yet done**: confirming on the real frame that (a) Instrument Serif/Archivo actually load
  (this session's sandbox couldn't reach Google Fonts to check, fell back to a generic serif in
  screenshots — should be fine with real internet access, but worth eyeballing), and (b) the
  snow/icon-float animations run smoothly given the frame's WebView has already shown slower
  event timing than expected (see the Countdown rail-button entry below).

### 2026-12-12 (Countdown short-tap bug: reproduction attempt + fix applied, pending on-device test)
- Picked back up the previously-logged "left-rail Countdown button: short tap closes the sheet
  instead of keeping it open" bug (reported 2026-12-06, not fixed at the time — see the
  2026-12-06 entries below for the original report and the first, mistaken root-cause guess).
- **Also fixed, earlier in this same session**: the Diet Mt. Dew / Walmart categorization issue
  recurred — turned out to be a genuinely different cause than the 2026-12-06 catalog fix. See
  the "Second gotcha" note under the Shopping tab section above: the catalog entry was already
  correct, but a Diet Mt. Dew item added to the list *before* that fix was sitting in the frame's
  own `localStorage` with the old (wrong) store baked in, and `shopping.js`'s `add()` only reads
  the catalog for brand-new items, never re-checks it for one already on the list. Fix was just
  manually clearing/re-adding the stale item — no code change needed. User confirmed: "That
  fixed it."
- **Countdown bug investigation**: re-read `App.sheet` in `js/app.js` and the rail's
  `pointerdown`/`click` handlers again — nothing new found by inspection alone (this had already
  been looked at once, see 2026-12-06 below). This time, built an actual reproduction instead of
  just re-reading code: a Playwright script (`/tmp/test_countdown.js`, scratch, not committed)
  that opens the dashboard in a touch-enabled browser context and does a real
  `page.touchscreen.tap()` on the Countdown rail button, with every `pointerdown`/`touchstart`/
  `touchend`/`pointerup`/`click` event logged with a timestamp, and the sheet's `is-open` class
  polled every 10ms for a second afterward.
- **Result**: confirmed the trailing synthetic `click` event really does land on `.sheet-scrim`
  (not back on the rail button) — about 36ms after `pointerdown`, exactly the race the code
  comment above the `setTimeout` describes. But in this simulated run, the sheet **stayed open**
  the whole time (`close()` was never invoked) — the opposite of what happens on the real frame.
  That means the local/headless browser's touch-to-click dispatch timing doesn't match the real
  device's; the deferred listener in this test was evidently either attached in time, or the
  close didn't fire for some other reason specific to the simulation. Either way, it confirms the
  race is real without pinning down the real device's exact timing — concluded further
  code-reading or local-only testing wouldn't get further without actual on-device telemetry,
  which isn't available in this environment.
- Checked for existing standard tap-delay mitigations before concluding this was a timing issue
  rather than something else: `touch-action: manipulation` is already set globally on `body` in
  `css/base.css`, and `user-scalable=no` is already set in `index.html`'s viewport meta tag. Both
  present, bug still reported on-device — consistent with this specific WebView just not fully
  honoring one of those, or having extra dispatch latency past what they guard against.
- **Fix applied** (low-risk, reversible, doesn't require knowing the exact real-device timing):
  widened `App.sheet`'s scrim-click-listener defer in `js/app.js` from `setTimeout(fn, 0)` to
  `setTimeout(fn, 350)`. 350ms is comfortably past normal trailing-click arrival on slower
  hardware, while still being imperceptible to someone deliberately tapping the scrim to dismiss
  the sheet (human reaction time to decide-then-tap again is normally well over 300ms). Bumped
  the cache-buster (`CB` in `js/main.js`, matching `?v=` query param in `index.html`) from `v=53`
  to `v=54` per this project's convention, so the frame picks up the change on its next load.
  Committed and pushed.
- **Not yet done**: testing an actual short tap on the Countdown button on the physical frame to
  confirm the sheet now stays open. This is a "best available fix given the evidence," not a
  confirmed-working one yet — if 350ms still isn't enough margin on-device, the next step would
  be to push the delay higher still (there's a lot of room before it becomes noticeable), or to
  add temporary on-screen/console timestamp logging to actually capture the real device's timing
  directly, since local simulation has now been tried and shown not to match it.

### 2026-12-10 (resolved: frame showing placeholder content — real root cause found)
- **This started as a continuation of a problem first reported 2026-12-09** ("frame needs to be
  re-opened, showing placeholder content, unplug/replug doesn't fix it") and took most of a
  week and several dead-end troubleshooting rounds to actually solve, mostly because the
  starting assumption — this repo's own prior notes, saying the dashboard runs in a
  "WebView Browser Tester" browser app, kiosk-ified via a JS `requestFullscreen()` tap-trigger
  — was **wrong**, or at least no longer matched reality, and nobody questioned it until it
  stopped producing results. Writing up what actually happened in detail, including the dead
  ends, since the same wrong assumption could easily resurface and waste time again otherwise.
- **2026-12-09**: user reported the frame showing placeholder content, power-cycling didn't
  help. Without device access, walked through the old (wrong) mental model: assumed the issue
  was a WebView Browser Tester app config problem, talked through ADB as a way to see the
  screen remotely. User didn't remember the frame's on-screen navigation well enough to
  self-serve, and ADB wasn't actually used yet at this point — session paused here.
- **2026-12-10, early**: user got back into what they described as "WebView Browser Tester"
  themselves and loaded the real dashboard URL manually — so far still consistent with the old
  model. Confirmed the URL loaded the actual dashboard content correctly.
- **2026-12-10, fullscreen troubleshooting (dead end)**: dashboard was loading but with a
  visible browser address bar, not fullscreen/edge-to-edge. Based on the (wrong) WebView
  Browser Tester model, tried: (1) tapping the screen to trigger the existing
  `requestFullscreen()` call in `js/main.js` — user reported **nothing visible happened at
  all**; (2) checking the app's own in-app menu for a fullscreen/immersive toggle — none found;
  (3) suggested "Add to Home Screen" as a fix — **user correctly pushed back that this wasn't
  needed at original setup or the last time this happened a few days prior**, which was the
  first real signal the WebView Browser Tester model was wrong, not just incomplete; (4) ruled
  out `js/sleep.js`'s idle overlay as the culprit (checked its schedule — frame was in an awake
  window at the time, overlay would've been closed/non-interactive); (5) attempted to drive
  ADB screenshots remotely via this session's device bridge — **learned the bridge's
  `device_bash` runs in a sandboxed Linux VM with no real access to the bound Windows laptop's
  actual hardware/USB/ADB**, not a shell on the real machine as assumed; backed out of that
  entirely once the tool's own error message clarified this. (6) User separately reported the
  laptop had stopped recognizing the frame over USB at all, closing off the ADB path anyway.
- **2026-12-10, the actual breakthrough**: told to try on-device-only steps (force-close/reopen
  the app, check Android's own per-app settings, try a long-press). User power-cycled the frame
  once more and this time **actually read what was on screen instead of us both assuming it was
  still "WebView Browser Tester"**: a completely different screen — a countdown ("Opening the
  Dashboard in Xs") pointed at `https://home-dashboard.webos.workers.dev/` (a generic demo, not
  our dashboard), with buttons "Open dashboard now," "Android settings," "Wifi settings,"
  "Firefox." This was the first real evidence that an entirely different piece of
  software — not a browser at all — owns the boot sequence. (Tapping "Firefox" on an earlier
  pass had frozen the frame solid, requiring yet another power cycle — avoid that button.)
  Tapping **"Android settings"** led to genuine Android Settings. From there: Apps → Default
  apps → Home app listed three choices — **Frameo**, **Firefox Home**, and **Home HQ**. Frameo
  is a commercial digital-photo-frame app (almost certainly the Onn's stock software — this is
  what the "placeholder content" actually was/is). "Home HQ" is literally the `name` field in
  this repo's own `manifest.json` — i.e. the dashboard really had been installed as a proper
  Android app via "Add to Home Screen" at some point during original setup (likely via
  Firefox, which explains why Firefox Home is also in that list as a side effect), and Android
  was simply defaulting back to Frameo after power loss instead of staying on Home HQ.
  **Selecting "Home HQ" from that list fixed it immediately** — dashboard, fullscreen, no
  browser chrome, no reboot needed.
- **Corrected `FRAME_NOTES.md`'s "Physical frame" section and `BACKLOG.md`** to replace the
  wrong WebView Browser Tester model with the real one (see "How the frame actually boots /
  displays the dashboard" above) and logged the confirmed fix as a Done item in `BACKLOG.md`,
  including the two things to avoid (the generic demo URL, and the Firefox button that froze
  it). **Lesson for next time a physical-frame issue won't resolve the expected way**: check
  whether the actual on-screen behavior still matches what's documented here *before* spending
  more effort refining troubleshooting steps built on that documentation — in this case, the
  first sign Something Was Off (user pushing back that "Add to Home Screen" wasn't needed
  before) should have prompted questioning the whole model immediately, rather than continuing
  to patch around it for two more rounds.

### 2026-12-06 afternoon (recipe ingredient scaling)
- **Added temporary ingredient-quantity scaling to the Meals view** (`js/views/meals.js`,
  `css/views/meals.css`). Tapping an ingredient's amount — in the Recipes-tab detail sheet or
  the expanded item under "This week" — swaps it for an inline input; typing a new amount and
  hitting Enter scales every other parseable amount in that recipe by the same ratio. A
  "Reset to original amounts" link appears whenever a recipe is scaled.
  - User explicitly wants this **temporary**, not a permanent edit to the recipe — confirmed
    with a one-word "Temporary" when asked. Nothing is written to `dashboard.json`; the scale
    factor lives only in the view's in-memory `V.scale` (keyed by recipe id) and is cleared
    automatically when the sheet closes (`openRecipeSheet`'s `onClose`) or the "This week" item
    is collapsed (the `data-toggle-item` handler, only on the closing transition). A full page
    reload also clears it, same as any other in-memory view state.
  - Ingredients are stored as plain free-text lines (e.g. `"2 lbs chicken thighs"`), not
    structured `{amount, unit, name}` data — there was no realistic way to change that without
    touching every recipe already in `dashboard.json`, so scaling works by regex-parsing a
    leading quantity off the front of each line and reassembling it after scaling. Handles
    whole numbers, decimals, ASCII fractions ("1/2", "1 1/2"), and unicode fraction glyphs both
    bare ("½ cup") and fused directly to a digit with no space ("1½ pounds" — this turned out to
    be how a real recipe in the data was actually written, caught by testing against it rather
    than synthetic examples). Lines with no leading quantity ("Salt and pepper to taste") are
    left untouched — nothing to scale. `numberToQty()` prefers a friendly fraction glyph
    (⅓, ⅔, ¼, etc.) when the scaled value lands within a small tolerance of one, falling back to
    a rounded decimal otherwise, so results read like a recipe rather than like calculator output.
  - `ingredientsHTML(r)` (shared by both call sites) now renders each ingredient's leading
    quantity as either a tappable button, an inline `<input>` (while that one line is being
    edited), or plain text (no parseable quantity) — wrapped in a `[data-ing-wrap]` container so
    either call site can re-render just that piece. `wireQtyEditing(root, repaint)` is the
    shared click/keydown/focusout wiring (Enter or blur commits the edit, Escape cancels); the
    "This week" pane passes the view's existing `paint()` as `repaint`, the sheet passes a small
    closure that replaces just its `[data-ing-wrap]` node so the rest of the open sheet (chips,
    scroll position) doesn't get disturbed.
  - Adding a scaled ingredient to the shopping list now passes the *scaled* text through to
    `addIngredientToShopping()` rather than the recipe's original text — more correct in spirit
    ("I only need 1 lb, so that's what should go on the list"), though in practice the shopping
    list's own data model only tracks a plain item count (not a unit amount), so this doesn't
    yet change what actually shows up there. Worth revisiting if the shopping list ever grows a
    "how much" field of its own.
  - Tested locally (Playwright at 1280px, real recipe data) end-to-end: parsing against the
    actual "Chicken Marsala" recipe's mixed-format ingredient list, scaling up and down,
    confirming the reset link works, confirming scaling resets on both the sheet-close path and
    the This-week collapse path, and confirming the add-to-shopping toast still behaves
    correctly. `js/main.js`'s `CB` bumped 52 → 53 (and `index.html`'s script tag to match).
  - While reading `App.sheet` for an unrelated reason, noticed the open "Countdown" short-tap
    bug's logged root-cause guess (pointerdown/trailing-click race) is contradicted by code
    already in place to prevent exactly that — corrected the note in both `BACKLOG.md` and the
    "Known open issues" section above; the actual cause is still unknown.

### 2026-12-06 morning (short follow-up)
- **Photo captions on the slideshow now show Month/Year only** (e.g. "November 2026"), not the
  full date. The Pair/Collage/Polaroid layouts already did this; only the single-photo
  Cover/Fit caption still showed the full date (`js/slideshow.js`'s `caption()` — changed to
  always use `m.monthYear`). Gallery.html's edit form intentionally still shows/edits the full
  exact date — that's unaffected, only the slideshow *display* changed.
- **The "Fetch +frame email photos" scheduled task (`trig_01FsCxtCdQ3fkZMXdwYkR6wJ`) now
  honors an explicit date/place written in the photo email's body**, instead of always using
  the email's send date and only loosely inferring place. User can now write e.g.
  "July 4, 2023, Lake Lanier cabin" in the body of an email to `+frame@gmail.com` and that
  will be used verbatim (date parsed to `YYYY-MM-DD`, month+year-only is accepted too — defaults
  to the 1st of the month; place used as typed). Falls back to the old behavior (email send
  date; place only if the subject/body clearly states one) when nothing explicit is written.
  This only updates the *task's instructions* — nothing in the dashboard's own code changed.

### 2026-12-05 evening → 2026-12-06 morning
Main thread: grocery list → iPhone Reminders sync was completely broken (items added on the
live dashboard never reached the Sheet queue), plus a string of smaller Shopping-tab requests
once that was fixed.

- **Root-caused and fixed the grocery sync.** Spent a long time ruling out cache-busting,
  JS errors, and the dashboard's own code (all fine) before testing the Apps Script's
  `/exec?action=groceries` URL directly from a browser with no Google session — got
  "Sorry, unable to open the file at this time" instead of JSON, even though the deployment
  "worked" when the owner tested it signed in. Root cause: the dashboard's `no-cors` fetch
  can never see this failure, so it silently ate every request. Fixed by deleting the old
  deployment and creating a fresh one: new URL
  `.../AKfycbyEv82GfoU9EF2YizTOSUebscfLpj-jKB0EhZOX8Fo8ukskNtyaQCRN_mToQ5vy6jio/exec`.
  Rewired `js/app.js`, `gallery.html`, and two scheduled tasks to it. Then discovered the
  user's iOS Shortcut *also* had its own stale copy of the old URL (a manually-typed value
  the code-side rewiring couldn't touch) — updated that too. Confirmed working end-to-end:
  item added on live site → appears via `?action=groceries` → Shortcut pulls it into Reminders
  cleanly, no stray IDs.
- **Added Trader Joe's and Walmart as stores.** Straightforward data change
  (`stores` + `catOrder` in dashboard.json), but testing at the frame's real 1280px width
  (not just a default browser window) revealed the store-tabs and "Add to" pill rows don't
  wrap — Walmart's tab and add-button were running completely off-screen, not just tight.
  Fixed with `flex-wrap` + smaller buttons in `css/views/shopping.css`.
- **Removed the "Send to phone" QR code feature** (camera icon, `js/vendor/qrcode.js`, its
  sheet/markup) — the user asked for it gone now that sync is automatic. This freed up header
  width, which caused a new minor bug: the store-tabs pill's shaded background stretched to
  fill the freed space instead of hugging its buttons (`flex: 1 1 auto` was the culprit; fixed
  by switching to `flex: 0 1 auto`).
- **Added per-store "Usuals" tiles** (new `usualsByStore` key in dashboard.json). Hit a real
  bug along the way: `js/real-data.js` only copies a fixed allowlist of fields onto
  `window.DATA`, so the new key was silently dropped until explicitly added there. Also had
  to make store-tab clicks repaint the Usuals panel (previously it was store-independent, so
  nothing ever repainted it on tab switch).
- **Reordered stores** (Other moved from 3rd to last) and **trimmed Other's Usuals** (removed
  Diet Mt. Dew — it's now Walmart-only, not also Other).
- All of the above verified locally via Playwright at the real 1280px frame width before
  pushing, each time.
- User asked for this notes file to be created, specifically because detail was being lost
  across conversation summarization — this file is the result. Going forward: append an entry
  here at the end of every session, in addition to (not instead of) keeping `BACKLOG.md` current.
