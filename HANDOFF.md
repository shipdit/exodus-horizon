# HANDOFF

**Project:** EXODUS: HORIZON — see `docs/SPEC.md` (the brief, verbatim) and `CLAUDE.md` (rules).
**Resume:** read this file, `git log -5`, run `python3 tools/build.py && node tools/smoke.cjs`, continue at the first unfinished item.

## Done
- Phase 0: scaffold. Boots to title, zero console errors.
- Phase 1: the toy. Drive, jump, dive, land PERFECTs, launch lever, summary, restart. Smoke gate p1 passes (bot: ~1,000 m / 60 s, 7 PERFECTs, 1 ms frames).
- Phase 2: hangar and grid. 4 chassis, grid editor, 37 parts with art, synergies, per-part HP, save round-trip. Smoke gates p2 pass.
- Phase 3: combat. Turrets, 6 Act I machines, siphon, outposts, loot, part damage + repair. Smoke gate p3 passes (bot: 24 kills, 1 tanker drained in 90 s).

## Next
- Phase 4: progression (resources, 12 upgrade lines, Salvage Market, blueprints/Mk, contracts, milestones, reward breakdown, tools/balance.cjs).
- Pacing note for Phase 4: the bot currently drives ~1,300 m on run 1 (target 350–600 m). Tune base speed/fuel/lift with `tools/balance.cjs`.

## Known issues
- **Tag pushes are refused (HTTP 403) by this session's git proxy.** `main` pushes work. Phase tags (`phase-N`) exist only in the local clone; each phase is still one commit titled `Phase N: …`. For the final release the workflow accepts a manual dispatch with `tag` + `ref`, and `gh release create --target` creates the tag server-side.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
