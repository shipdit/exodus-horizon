# HANDOFF

**Project:** EXODUS: HORIZON — see `docs/SPEC.md` (the brief, verbatim) and `CLAUDE.md` (rules).
**Resume:** read this file, `git log -5`, run `python3 tools/build.py && node tools/smoke.cjs`, continue at the first unfinished item.

## Done
- Phase 0: scaffold. Boots to title, zero console errors.

## Next
- Phase 1: the toy (terrain, Dune Buggy physics, controls, landings, camera, juice, launch lever, STALLED/WRECKED, summary, restart).

## Known issues
- **Tag pushes are refused (HTTP 403) by this session's git proxy.** `main` pushes work. Phase tags (`phase-N`) exist only in the local clone; each phase is still one commit titled `Phase N: …`. For the final release the workflow accepts a manual dispatch with `tag` + `ref`, and `gh release create --target` creates the tag server-side.

## Notes for the owner
- Commits go to `main` and are mirrored to `claude/practical-pasteur-3tpsxy`.
