# app-common

The master copies of the files every Gluminou app shares, so all the apps follow the same system.

| File here | Copied into each app as | What it does |
| --- | --- | --- |
| `sync.js` | `sync.js` | Sync between devices through a private `Gluminou/<app>-data` repo, one GitHub key per person. With `window.APP_ADULT_GATE(go)`, Disconnect and changing the key of a connected device wait for the app's adult check |
| `updates.js` | `updates.js` | Version number, Check for update, What's new, the update bar. Folded by default into one line (sync state, version, a gear); the gear opens the sync section and the update tools. A sync error stays open. Optional `window.APP_FOOTER_LINKS` adds an app's own links behind the gear (none by default). Optional `window.APP_ADULT_GATE(go)` puts the gear behind the app's own adult check (none by default). With `window.APP_UPDATE_BAR_OK()`, the app hides the floating Update bar where it would be in the way (a game, a test) |
| `ci/verify.mjs` | `.github/verify.mjs` | CI: syntax, version in step, the build of the last release above the one before, the page loads without errors or missing files |
| `ci/check-common.mjs` | `.github/check-common.mjs` | CI: this list is respected (shared files identical to the masters, home-screen install complete) |
| `tools/release.mjs` | `tools/release.mjs` | Publishes a version: page, `version.json` and `changelog.json` in step. The build stamp is the UTC minute, but always above the previous build, so two releases in the same minute still differ |
| `tools/content.mjs` | `tools/content.mjs` | Writes an app's content (recipes, songs, schedule...) into `data.json` of its private repo |
| `tools/icons.py` | not copied | Draws home-screen icons in the house style |

`files.json` is the list `check-common.mjs` reads. Each app's CI runs it on every push and goes red when a copy differs from its master, so no app drifts away unnoticed.

## The common system, app by app

Every app has:

- `index.html` (built from a source file when the app has a build step), `manifest.webmanifest`, `icon-180.png`, `icon-192.png`, `icon-512.png`, and the page links to the manifest and the 180 icon.
- `updates.js`, `version.json`, `changelog.json`, `tools/release.mjs` (with `tools/release.json` when the page has a build).
- `.github/workflows/verification.yml` running `verify.mjs` and `check-common.mjs`, plus any build check of its own.
- `sync.js`, an `APP_SYNC` declaration in the page and the private repo `Gluminou/<app>-data`. The page redraws when `sync.js` fires a `storage` event for one of its keys. Load it before the app's own scripts and declare `first: true` when losing a save would hurt (a game): an old value brought back by the device's storage is then never sent, and is put right before the app reads it.
- **Locked by default.** Without a key that opens its private repo, an app shows only a full-screen card asking for the key. `lock: false` is refused by the CI check.
- **Content in the private repo.** Whatever is personal and built into an app (recipes, songs, a schedule, a floor plan, a duty list, a budget) is not in its public repo: it is a JSON file in `Gluminou/<app>-data`, written into that repo's `data.json` under the key named by `content` in `APP_SYNC`, with `node tools/content.mjs put <content.json> data.json <key>`. The page reads it from the device's storage at start, and reloads itself when it changes.

## Changing a shared file

1. Change it here and push. The tests in `.github/workflows/tests.yml` must pass.
2. Copy it into every app that uses it, then publish each app with `node tools/release.mjs patch "..."`.
3. Until step 2 is done, those apps' CI is red. That is on purpose: it lists what is left to update.

## A new app

1. Copy the files above into the new repo, declare `APP_SYNC` (with `content` when the app has content of its own) and keep the content out of the public repo from the first commit.
2. Draw its icons: `python3 tools/icons.py <app> <repo folder>` after adding a drawing to `icons.py`.
3. Glums creates `Gluminou/<app>-data` (private) and ticks it on the keys of the people who should open the app.

## Backlog

`backlog/` is the reference for the backlog boards of every project (one private artifact « Backlog <project> » each): `METHODE.md` (the rules), `page.html` (the board), `page.mjs` (creates, upgrades and checks a board), `VERSION` and `JOURNAL.md`. A change to how the backlog works is made here, whichever project it comes from, and each board catches up with `node backlog/page.mjs maj`. Cards never go in this public repo.

## Tests

```
node test/merge.test.mjs     # merge rules of sync.js
node test/backlog.test.mjs   # the backlog template and its upgrade
node test/e2e.mjs            # two simulated devices against a fake GitHub (needs Playwright)
node test/retour.mjs         # storage gone back in time, full storage, offline saves (needs Playwright)
node test/lock.mjs           # the key screen, content arriving, revoked key, disconnect
node test/footer.mjs         # the folded footer: one line, the gear opens sync and updates
node test/release.test.mjs   # build stamps always go up, verify.mjs refuses one that does not
```
