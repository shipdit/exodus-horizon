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

## Owner art direction (binding)
- Rugged retro pixel look; gritty, dirty, scrapped-up, war-torn, steam-punky. No clean cel/vector look, no rounded blobby fairings.
- Chassis are bare frames; parts and bricky layered plating make the silhouette. Nothing may float: everything mounts to the frame rails.
- Chassis must be compellingly different in shape and in play.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
