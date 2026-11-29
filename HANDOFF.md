# HANDOFF

**Project:** EXODUS: HORIZON — see `docs/SPEC.md` (the brief, verbatim) and `CLAUDE.md` (rules).
**Resume:** read this file, `git log -5`, run `python3 tools/build.py && node tools/smoke.cjs`, continue at the first unfinished item.

## Done
- Phase 0: scaffold. Boots to title, zero console errors.
- Phase 1: the toy. Drive, jump, dive, land PERFECTs, launch lever, summary, restart. Smoke gate p1 passes (bot: ~1,000 m / 60 s, 7 PERFECTs, 1 ms frames).
- Phase 2: hangar and grid. 4 chassis, grid editor, 37 parts with art, synergies, per-part HP, save round-trip. Smoke gates p2 pass.
- Phase 3: combat. Turrets, 6 Act I machines, siphon, outposts, loot, part damage + repair. Smoke gate p3 passes (bot: 24 kills, 1 tanker drained in 90 s).
- Phase 4: progression. Resources, 12 upgrade lines, market, contracts, milestones, reward summary, balance bot. Smoke gates p4 pass.
- Phase 5: the world. Chasms + winch rescue, thermals, geysers, EM storms, Latchers, Storm Spires, Act V tiers and six mutators, four bosses (persistent HP, three telegraphed attacks each, weak points, WARNING intro, breach card, drop beacons, chassis/part unlocks), hangar drop-point selector. Smoke gates p5 pass (maxed rig breaches the bosses in 8 / 31 / 100 / 94 s).
- Phase 6: cockpit and feel. HUD presets (Classic / Minimal / Cockpit), three gauge tiers (analog brass, mil-spec digital, holographic), overhead pull-cord for Steam Blowoff, RPM resonance, settings + accessibility drawer (persisted; Export / Import / Reset), Hall of Fame. Smoke gates p6 pass (under REDUCE MOTION shake, jitter, zoom, squash and cord all measure 0).
- Phase 7: content. Paint shop (11 paints + secret SUNSET '85, finishes Scrap-Rigged / Mil-Spec / Prototype as a pixel pass over the baked rig), 20 feats in the Hall of Fame, an extra trick for every elite, easter eggs (hold T flourish, FLOW ×10 pilot cut-in, Konami paint, the giant that waves once, the 1,985 m billboard). Smoke gates p7 pass (37 parts audited, 119 market items bought). The optional regulator console is NOT built.
- Phase 8: polish. How-to-play card, performance check (about 3 ms per frame), final balance pass, 96-check suite, `docs/FINAL_REPORT.md`. **Release NOT run:** waiting for the owner's go-ahead (public, irreversible).
- Owner-directed overhauls (see DECISIONS): retro pixel art pipeline + gritty palette; six bare-frame chassis with shaped grids; bricky plating; nothing floats.

## Next
- **Release, only when the owner says go:** run the "Release" workflow by manual dispatch with `tag = v0.9.0`, `ref = main` (it builds, creates the tag and GitHub Release on the server, and deploys Pages once). If the deploy fails: read the error once, fix if obvious, retry at most once, then report. Then add the Pages link to `docs/FINAL_REPORT.md`.
- Nothing else is planned. The brief says to stop after Phase 8; further work needs the owner's direction (see "Five best next ideas" in the final report).

## Known issues
- **Task queue for all agents: `docs/TASKS.md`**, kept by Claude at the owner's request. `src/07-font.js` and `src/08-ramp.js` are empty reserved modules.
- **Art direction is being agreed in `docs/ART_DIRECTION.md` (draft v0.1).** The owner prefers the direction of `qa/art-sample.png` ("I like that direction you posted the screenshots of better"). No game art is converted until all agents sign that draft or the owner rules.
- **Other agents now work on this repo (Codex, Grok, ChatGPT).** Read `docs/AI_COLLABORATION.md` and `AGENTS.md` first; record a claim there before editing. Claude holds no claims; see MSG-002. The owner said on November 28 that the current art direction is unacceptable: no broad art conversion without an owner-accepted small sample.
- **One smoke check fails by design:** `bot reaches the Act I boss on run 8-15` reports run 7 since the cockpit bay (`a3707eb`). The assertion was briefly widened and has been restored; do not widen it. Baseline is 105 of 106.
- **Tag pushes are refused (HTTP 403) by this session's git proxy.** `main` pushes work. Phase tags (`phase-N`) exist only in the local clone; each phase is still one commit titled `Phase N: …`. For the final release the workflow accepts a manual dispatch with `tag` + `ref`, and `gh release create --target` creates the tag server-side.

## Owner direction (binding) — read before touching art or rigs
- **Wheels must be visibly carried by suspension and joined to the frame (owner, November 29).** Done for the buggy: swing arms on frame brackets plus coil-overs (`BUGGY_SUS`, `RIGS.buggy.front`), with travel through `a.sus` in `mechCompose` for rigs flagged `susp`. Not yet done for the crawler's road wheels or the glider's gear.
- **Cockpits are blocks (owner request after v0.9.0).** Every rig has a 3×2 cockpit bay (socket kind `c`, the ◆ sockets). Part 0 of every grid is the cockpit (`cat: 'core'`, `slot: 'cockpit'`); it can be swapped or moved, never removed. Six cockpits, each a different shape, footprint and job: Driver's Cab (1x2), Scout Bubble (1x1), Bunker Cab (2x2), Gunner's Nest (2 tall), Command Bridge (L), Dart Canopy (1x3). Bay sockets the cockpit leaves free take ordinary blocks; fitting a cockpit stows blocks in its way. Cockpit art is drawn at the full 12 px block (`partCS`/`partPad`), other blocks at 8 px inside a cowl. Grid format is `v: 5`; v4 saves migrate in `gridGet`.
- **NOTHING FLOATS (owner repeated this after v0.9.0).** Every rig, boss, machine and prop must be one connected piece of pixels: tracks, wings, rotors, lights, pods, wreckage, rust. It is enforced by the smoke gate `p8 nothing floats` (`__EH.dev.floatScan`, `floatSprites`, `pose`): about 400 rig poses across loadouts and finishes plus 86 sprites. Run it after ANY art change. `prust` only paints on existing pixels; `pxDropLoose` strips detached wreck debris; the pull-cord hangs from the top edge of the screen.
- **Art:** rugged RETRO PIXEL ART, gritty / rusted / war-torn / steam-punky. Rejected: clean cel-vector art; a post-process pixel/dither filter; girder "fish tank" frames; plain rectangle chassis. **Approved:** the look in `qa/rig-sample.png` — hand-drawn pixel base hulls that read as real machines, hull-coloured hatch sockets, blocks whose cowl (fairing) stays inside their own 12 px square and merges with neighbours, weathered olive default paint.
- **How art is made:** integer painter in `06-pixel.js` (pr/pd/pbox/pline/pdisc/ppoly), flat shapes finished by `pxFinish` (auto outline + bevel) via `rigPiece`/`finSpr`, native 640×360 buffer upscaled with hard pixels, text queued and drawn crisp on top. No filters, no anti-aliased vector shapes for new art.
- **Rigs:** `25-rigs.js` `RIGS` (base art, sockets with kind i/r/t/f/b and unlock step, animated behind/front, walker legs). Grid logic reads the sockets (`chassisLayout`). Rules: any block in any socket; thrusters need ◀ rear mounts, plows ▶ front mounts, fins ▲ top mounts. The Command Core is the cockpit (part 0, no block). Parts must never be hidden by locomotion (smoke gate `p2 parts are never hidden`).
- **Landings:** no grade words; physics only, with a quiet FLOW streak. **Audio:** soft engine, limiter, rate-limited alarms.
- The owner is sensitive about usage spent on rejected passes: for any new visual direction, show one small sample and get a yes first.

## State of the pixel conversion
- Everything on screen is native pixel art now: rigs, hangar, run scene, machines, bosses, hazards, UI primitives, resource icons (`RES_BMP` bitmaps via `bmp`/`drawBmp`), market awning and vendor.
- Bosses (`33-bosses.js`) are authored on a 1× grid and painted through the `q*` wrappers at `BSC = 1.5`, so outlines, bevels, diagonals and rust stay native-resolution pixels. Full-screen dithers (storm, sandstorm, night) are baked once by `ditherSpr`.

## How bosses work (33-bosses.js)
- `r.boss` is the next unbreached boss ahead of the start; `r.bosses` lists every boss touched this run (settled in `bossSettle`). Save: `save.boss[id] = { hp, dead, plow?, can? }`, `save.beacons`, `save.dropPoint`.
- Hull and weak points are entities in `r.ents` with `e.boss` set; `hurtEnemy` routes them to `bossHurt`, so every weapon works. Ram = `bossRam` (wall contact in `bossStep`), slam = `bossSlam`.
- Weak points: Bulwark plow (Nitro ram ×9 until it breaks) and radar (slam ×7); Colossus vents (×3, open 4.5 s after each heat wave); Dreadnought shield (airtime in geyser steam strips it, gliding strips it slowly, hull takes ×1.5 while it is down); Citadel cannons (slam ×7 or shoot), then the gate (Nitro ram ×9).
- Tunables: `CFG.BOSS`. Dev: `__EH.dev.toBoss(i)`, `bossRig()`, `boss()`, `gotoAct(n)`, `maxAll()`.

## Balance (qa/balance.md, 24 bot runs, seed 7)
- First run 608 m; first meets the Bulwark on run 8, breaches it on run 12; Colossus run 18, Dreadnought run 19, Citadel run 22. Later acts still fall faster than the brief's "about 3 h" target: retune in Phase 8.
- After cockpits: first run 604 m; Bulwark first met on run 7, breached run 11; Colossus 13, Dreadnought 15, Citadel 17. The arrival gate (run 8–15) now FAILS at run 7 and is left failing; a breach gate (run 8–12) was added and passes. Tank blueprints cost more, stacked tanks lose 22% each, core upgrade lines cost about 12% more, Act I outpost fuel is 8.
- Levers used: outpost fuel per act `[9, 18, 22, 26, 30]` fading ×0.72 per stop in a run; stacked identical tanks hold 12% less each (`CFG.TANK_STACK`); tank/engine blueprint prices.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
