# HANDOFF

**Project:** EXODUS: HORIZON — see `docs/SPEC.md` (the brief, verbatim) and `CLAUDE.md` (rules).
**Resume:** read this file, `git log -5`, run `python3 tools/build.py && node tools/smoke.cjs`, continue at the first unfinished item.

## Done
- Phase 0: scaffold. Boots to title, zero console errors.
- Phase 1: the toy. Drive, jump, dive, land PERFECTs, launch lever, summary, restart. Smoke gate p1 passes (bot: ~1,000 m / 60 s, 7 PERFECTs, 1 ms frames).
- Phase 2: hangar and grid. 4 chassis, grid editor, 37 parts with art, synergies, per-part HP, save round-trip. Smoke gates p2 pass.
- Phase 3: combat. Turrets, 6 Act I machines, siphon, outposts, loot, part damage + repair. Smoke gate p3 passes (bot: 24 kills, 1 tanker drained in 90 s).
- Phase 4: progression. Resources, 12 upgrade lines, market, contracts, milestones, reward summary, balance bot. Smoke gates p4 pass.
- Owner-directed overhauls (see DECISIONS): retro pixel art pipeline + gritty palette; six bare-frame chassis with shaped grids; bricky plating; nothing floats.

## Next
- Phase 5: the world (Acts I–V hazards, chasms + winch, thermals/geysers, EM storms, Latchers, Storm Spires, 4 bosses with persistent damage, drop beacons, Act V tiers/mutators). Boss unlocks: skiff (boss 1), strider (boss 2), gyro (boss 3).

## Known issues
- **Tag pushes are refused (HTTP 403) by this session's git proxy.** `main` pushes work. Phase tags (`phase-N`) exist only in the local clone; each phase is still one commit titled `Phase N: …`. For the final release the workflow accepts a manual dispatch with `tag` + `ref`, and `gh release create --target` creates the tag server-side.

## Owner direction (binding) — read before touching art or chassis
- **Art:** rugged RETRO PIXEL ART, gritty / rusted / war-torn / steam-punky. The owner rejected (1) the clean cel-vector look and (2) a post-process pixel/dither filter over vector art ("disgusting filter"). Art must be authored as real pixel art (integer painter in `06-pixel.js`, native 640×360 buffer, text crisp on top). The owner asked for it to "look like Synergon" — an unknown reference; a screenshot/description was requested. Do not start another full art pass before the owner confirms a style sample.
- **Converted to pixel so far:** the rig (frame, parts, locomotion) in `23-partart.js` / `24-pixelmech.js`. **Not converted yet (still old vector code drawn into the low-res buffer, looks soft):** terrain, sky/backdrop, launch deck, particles, projectiles, pickups, outposts, enemies, hazards (41-hazards.js, written but NOT in build.json), UI panels/buttons, title, hangar background, pilot, vendor.
- **Chassis:** plain rectangular frames (no square walkers), every cell usable from the start; only three edge rules (thrusters REAR edge, plows FRONT edge, fins TOP edge). Fairings stay inside their own square. Parts must never be hidden by wheels/rotors/legs (locomotion draws behind; smoke gate `p2 parts are never hidden`).
- **Landings:** no grade words (PERFECT/GOOD/OK/ROUGH removed from the screen); physics only, with a quiet FLOW streak.
- **Audio:** engine must be soft and non-fatiguing (rewritten: low rumble that settles on steady cruise, master limiter, rate-limited klaxons).
- The owner is unhappy with usage spent on rejected art passes: show a small sample and get a yes before converting everything.

## In flight
- Phase 5 (world/bosses) paused. `src/41-hazards.js` is written against the old vector drawing and is not in the build; terrain already has boss-arena flattening and chasm generation.
- Balance drifted after the chassis change (bot reaches 2,500 m on run 19; target 8–15): retune with `tools/balance.cjs` after art is settled. The smoke check `bot reaches the Act I boss on run 8-15` currently FAILS for that reason.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
