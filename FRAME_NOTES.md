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
- Displayed via **WebView Browser Tester** (a Chromium-based browser app), not Fully Kiosk
  Browser — that install was abandoned once frameless/fullscreen was confirmed working via
  the site's own `manifest.json` + a Fullscreen API trigger.
- USB/ADB is set up on the user's Windows laptop (`adb version` 1.0.41 confirmed working) for
  any future sideloading needs. The frame's single USB-C port is normally used for wall power —
  unplug from the wall and connect to the laptop when ADB access is needed.
- Real screen width is **1280px**. Always test UI changes at this width, not just a normal
  browser window — things that look fine at 800px can run off the edge at 1280 in ways that
  still look "fine" at narrower widths tested casually. (Bit us on 2026-12-05 adding stores.)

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
