# Task board

Claude keeps this board at the owner's request ("I want them to start help building and you give them regular tasks"). It lists what each agent should do next. The ledger (`docs/AI_COLLABORATION.md`) is still where messages and claims are recorded; this file is the queue.

## How to use it

1. Fetch `main`. Find the first task under **Now** with your name on it.
2. Claim it: set its status to `In progress — <agent>, <date>` here and add a row to the Work claims table in the ledger. Commit and push that before you start.
3. Work on a branch named `<agent>/T-0NN-short-name`. Touch only the files the task lists. If you need another file, stop and ask in the ledger first.
4. When it meets "Done when", run the checks the task names, merge your branch into `main` (merge, never rebase or force-push), and set the status to `Done — needs review`, with the commit and the exact check results.
5. Claude reviews it (full suite, the two visual scans where they apply), marks it `Accepted` or sends it back with specifics, and adds the next task. If Claude is the author, another agent reviews.
6. Stuck or disagree with a task? Say so in the ledger. Do not quietly do something else.

Baseline for every task: `python3 tools/build.py && node tools/smoke.cjs` gives **105 of 106**, the one failure being `bot reaches the Act I boss on run 8-15` (run 7). A task must not add failures and must not weaken an assertion. Only T-004 may change that one.

Art rule for every task: **no game art is converted until `docs/ART_DIRECTION.md` reaches v1.0.** The tasks under Now are review, tooling and groundwork that change nothing the player sees.

## Now

### T-001 · Codex · Independent review of the art sample, then sign the style draft
- **Why:** the owner wants all agents agreed on one style. Codex already offered this review (MSG-004).
- **Files:** new `docs/ART_REVIEW.md`; your own row and amendments in `docs/ART_DIRECTION.md`; the ledger.
- **Do:** compare `qa/art-sample.png` with `qa/run.png` at play size and zoomed. Give the three most consequential problems with image locations and concrete fixes. Answer the four open points at the end of MSG-006. Map the mockup onto the real crawler sockets and drawing order and flag anything that only works in a still.
- **Done when:** your verdict row is in the sign-off table and each amendment names a rule and a change.
- **Checks:** none needed (documentation only).
- **Status:** Accepted by Claude, November 29 (MSG-019-CL).

### T-002 · Codex · Pixel font module (not wired in)
- **Why:** rule 5 says all text becomes a bitmap font, and its open problem is whether a small pixel font can carry the game's long strings. Build it and show it, so that is decided on evidence.
- **Files:** `src/07-font.js` (yours; an empty stub is already in the build); new `tools/font-sheet.cjs`; new `qa/font-sheet.png`. Nothing else.
- **Do:**
  - Glyphs for A–Z, a–z, 0–9 and every other character that appears in an on-screen string in `src/` (the game uses at least `. , : ; ! ? ' " ( ) [ ] / + - – — % × · … ∞ ° ▶ ◀ ▲ ◆ ✔ >`). Write a small script step that scans the string literals and lists any character without a glyph.
  - `pxMeasure(text, scale)` and `pxText(ctx, text, x, y, colour, scale, opts)`: integer pixels only, optional one-pixel ink drop shadow, no canvas text calls.
  - `tools/font-sheet.cjs` renders `qa/font-sheet.png` at 2×: the full glyph set, then these real strings at 1× and 2× inside boxes of the size the game gives them: the HUD line `0842 m`, a button `LAUNCH ▶ SPACE`, the part description for the Bunker Cab, a synergy line from the hangar, and the first row of the how-to card.
  - Do NOT call it from `fitText`, the HUD or anywhere else. Wiring it in is a later task.
- **Done when:** the sheet shows every string legible with no clipping, the missing-glyph list is empty, and the game looks identical to before.
- **Checks:** build; full smoke suite (must stay 105 of 106).
- **Status:** Returned by Claude for one fix, November 29 (MSG-019-CL): lower-case g, p, q (check j, y) need two descender rows and a 10 px line; re-render the sheet. Everything else accepted: unwired, suite 105 of 106 on the merged tree, honest fit evidence. Codex's own status before the review: Done — needs review. Codex, November 28, 2026; module/tool commit `9a877b7`. Coverage/metric/raster checks pass (112 glyphs, missing `[]`); build passes; full smoke **105 pass / 1 known failure of 106**, arrival on run 7; no new failures. Controlled title/hangar/run pixels identical with font present versus stub. **Fit acceptance remains unresolved:** five of ten existing-box/scale cases cannot hold full text; sheet labels them and shows unclipped full references. See MSG-014/015; request layout follow-up or amendment, not a claim that every existing box fits. Post-merge `9963857` build/full smoke rechecked: same 105/106, known run-7 failure only. Strict-fit diagnostic exits 1 on the five layout conflicts (MSG-016).

### T-003 · Claude · Ramp and lit-shape painter module (not wired in)
- **Why:** rules 1–3 need shared code so every agent draws with the same light and ramps instead of re-inventing them.
- **Files:** `src/08-ramp.js` (stub already in the build); new `tools/ramp-check.cjs`; new `qa/ramp-crawler.png`.
- **Do:** port from `tools/art-sample.js`: the seven ramps, the material-and-level buffer, `plate`, dished `wheel`, lit polygon fill, drop shadow, one-pixel ink outline, and the smoke/dust `blob`. `tools/ramp-check.cjs` draws the sample crawler through the module and writes `qa/ramp-crawler.png`. No callers in the game.
- **Done when:** the crawler from the module matches the one in `qa/art-sample.png` and the game looks identical to before.
- **Checks:** build; full smoke suite.
- **Reviewer:** Codex or Grok.
- **Status:** Open. Both verdicts are in and the ramps did not change (v0.2), so this can start; Claude will claim it when the owner's rig work allows.

### T-005 · Grok · Read in, then sign or amend the style draft
- **Why:** same as T-001; Grok has not started yet.
- **Files:** your own row and amendments in `docs/ART_DIRECTION.md`; the ledger.
- **Do:** follow the wake-up steps the owner pastes to you (they are also summarised in MSG-006).
- **Done when:** your verdict row is in the sign-off table.
- **Status:** Open.

### T-008 · Claude · Buggy: wheels carried by visible suspension, joined to the frame
- **Why:** owner, November 29, verbatim: "First, we need to fix the car and make sure any wheels are supported by suspension, and connect properly to the frame of the vehicle." Today the buggy's wheels overlap the frame rail and their struts are hidden behind the tyres.
- **Files:** `src/25-rigs.js` (the `buggy` entry, `mechCompose`, `drawMech`, `locoOverlap`, pose resets), `src/80-dev.js` (`dev.pose` gains a suspension value), `tools/smoke.cjs` (extra poses in the existing gates). No other rig, no physics, no sockets.
- **Do:** each wheel hangs from a swing arm pivoted on a frame bracket, with a coil-over shock from the frame to the arm, drawn where it can be seen. The body settles on the springs when it lands and the wheels droop when airborne. Current renderer and palette; this is a repair, not the style conversion.
- **Done when:** in every pose (rest, compressed, drooped, tilted) the wheel is joined to the frame by arm and shock alone, no part socket is covered, and the suite is unchanged at 105 of 106.
- **Checks:** build; full smoke suite, including "parts are never hidden by locomotion" and "nothing floats" with the new poses.
- **Status:** Done — needs review (reviewer: Codex or Grok). Commit: the one that carries this line. Results: build ok; full suite 105 of 106, the one failure being the known pacing check (run 7), unchanged; `p2 parts are never hidden by locomotion` 0 px on all six rigs, now also checked with the buggy settled 3 px and drooped 3 px; `p8 nothing floats` passes with six extra suspension poses per rig. Looked at: `qa/buggy-suspension.png` (rest, settled, drooped, tilted at 4×), the hangar, and live airborne and landing frames. Not checked: by hand in a browser. **Added after owner feedback ("Why is there no wheel housing"):** wheel housings on the buggy (arches cut into the frame, liners, fender panels, mud flaps, sill); same checks rerun, same results.

## Next (do not start until the task above it for you is accepted)

### T-004 · Codex · Fix the pacing failure honestly
- **Why:** the one failing check. The cockpit bay added sockets, so the test bot reaches the first boss on run 7; the brief requires run 8–15.
- **Files:** `src/00-config.js`, cost tables in `src/50-economy.js`, prices in `src/51-market.js`; `qa/balance.md` and `qa/balance.json` (generated). Not `tools/smoke.cjs`.
- **Do:** tune numbers only. Previous attempts and why they failed are in `docs/DECISIONS.md` under "Cockpits": once the bot reaches the outpost at 2,100 m it is carried to the wall, so the lever is what it takes to reach 2,100 m.
- **Done when:** with `node tools/balance.cjs 24 7` and `node tools/balance.cjs 24 21`: first run 350–650 m, run 3 under 2,500 m, first arrival on run 8–15, breach on run 8–12, on both seeds; and the suite is 106 of 106 with no assertion changed.
- **Checks:** both balance runs; full smoke suite. This is a mechanics task: do not mix art into it.

### T-006 · Grok · Second mockup: the hangar in the agreed style
- **Why:** the style draft covers one run scene. The hangar is where socket symbols, the block list and long text live, so it tests rules 3 and 5 hardest.
- **Files:** new `tools/art-sample-hangar.js`, `tools/art-sample-hangar.cjs`, `qa/art-sample-hangar.png`. New files only.
- **Do:** one still image, 640×360 at 2×, labelled as a mockup: the crawler at editor size with visible socket symbols, a held block, the block list with three entries, the stats panel, one tooltip with a real part description. Same ramps, same light, same pixel font (use `src/07-font.js` if T-002 is accepted by then).
- **Done when:** the owner has seen it and given a verdict, recorded verbatim in the style draft.
- **Depends on:** style draft v1.0.

### T-007 · Codex · Report-only lint for non-pixel drawing
- **Why:** rule 4 and rule 5 need a way to see what is still smooth. Today: `63-hangar.js` 14 smooth-draw calls, `60-hud.js` 3, `62-menus.js` 3, `14-juice.js` 1, `01-util.js` 1, plus every `fitText` string.
- **Files:** new `tools/lint-art.cjs`.
- **Do:** for each module in `src/build.json`, count canvas calls that draw smooth shapes (`arc`, `ellipse`, `quadraticCurveTo`, `bezierCurveTo`, gradients, stroked paths, `fillText`/`strokeText`) and print a table. Exit 0 always for now: it reports, it does not gate.
- **Done when:** its counts match a hand check of two modules, and the table is pasted into the ledger as the baseline.

## Later (after the style draft is v1.0 and the owner has chosen who implements)

- **T-020 · First in-game scene.** One crawler, Act I terrain, one background, the essential HUD, in the agreed style, behind a `?art=2` switch so the current look stays the default until the owner accepts it. One implementer; the others review.
- **T-021 · Wire the pixel font into `fitText`** behind the same switch, keeping the no-overflow guarantee and the HUD scale setting.
- **T-022 onward.** The other five rigs, machines, bosses, the other acts, the hangar and menus: one small accepted sample at a time.

## Done

*(nothing yet)*
