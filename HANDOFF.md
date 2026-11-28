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

## Owner direction (binding) — read before touching art or rigs
- **Art:** rugged RETRO PIXEL ART, gritty / rusted / war-torn / steam-punky. Rejected: clean cel-vector art; a post-process pixel/dither filter; girder "fish tank" frames; plain rectangle chassis. **Approved:** the look in `qa/rig-sample.png` — hand-drawn pixel base hulls that read as real machines, hull-coloured hatch sockets, blocks whose cowl (fairing) stays inside their own 12 px square and merges with neighbours, weathered olive default paint.
- **How art is made:** integer painter in `06-pixel.js` (pr/pd/pbox/pline/pdisc/ppoly), flat shapes finished by `pxFinish` (auto outline + bevel) via `rigPiece`/`finSpr`, native 640×360 buffer upscaled with hard pixels, text queued and drawn crisp on top. No filters, no anti-aliased vector shapes for new art.
- **Rigs:** `25-rigs.js` `RIGS` (base art, sockets with kind i/r/t/f/b and unlock step, animated behind/front, walker legs). Grid logic reads the sockets (`chassisLayout`). Rules: any block in any socket; thrusters need ◀ rear mounts, plows ▶ front mounts, fins ▲ top mounts. The Command Core is the cockpit (part 0, no block). Parts must never be hidden by locomotion (smoke gate `p2 parts are never hidden`).
- **Landings:** no grade words; physics only, with a quiet FLOW streak. **Audio:** soft engine, limiter, rate-limited alarms.
- The owner is sensitive about usage spent on rejected passes: for any new visual direction, show one small sample and get a yes first.

## State of the pixel conversion
- Done: rigs, hangar editor, run scene (sky, parallax, terrain, launch deck, particles, shots, pickups, outposts, nine machines), UI primitives (`celBox`/`celCircle`/`rr`/`ink` are pixel bevels now), title backdrop, launch gauge.
- Still old vector drawing (soft): hangar wall bake + crew bots + pilot portrait (`63-hangar.js`), market awning + vendor (`51-market.js`), resource icons (`resIcon`), `41-hazards.js` (written for the old renderer, NOT in build.json).

## In flight
- Phase 5 (world/bosses) not started in the new style: write hazards and bosses as pixel art (`41-hazards.js` needs converting; bosses not written). Terrain already has boss-arena flattening and chasm generation.
- Balance drifted with the new rigs (bot no longer reaches 2,500 m in 20 runs; target run 8–15): retune with `tools/balance.cjs`. The smoke check `bot reaches the Act I boss on run 8-15` currently FAILS for that reason; the other 61 pass.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
