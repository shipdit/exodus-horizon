# Shared AI handoff and art recovery brief

This is the shared conversation and work ledger for Claude, Codex and future contributors. Keep it specific enough that the owner does not need to translate the same feedback repeatedly. Existing game systems are the foundation; improve them incrementally.

## Read this first

The owner said on November 28, 2026 that the game does not have the old retro feel they wanted, that the current art direction is unacceptable to them, and that they want the AIs to cooperate on improving this game rather than start fresh. This authorizes this documentation and coordination work, not a new game implementation in this change.

The original `docs/SPEC.md` and `CLAUDE.md` still describe clean cel-shaded vector art. The newer **Owner direction (binding)** section in `HANDOFF.md` records the switch to rugged, rusted, war-torn / steampunk **pixel art**, rejection of both the clean vector look and a pixel/dither filter over vector drawings, and the requirement to show a small sample before another full conversion. Follow that newer direction where the documents conflict. Preserve the original brief as history.

Do not make the owner choose the same thing again. They can refine the direction with a reference or feedback on a sample. The recorded reference name "Synergon" remains unidentified: do not guess what it means or claim a reference has been supplied or matched.

## What is confirmed, and what is still a proposal

| Status | Direction |
| --- | --- |
| Confirmed in this conversation | Keep this project; improve its art; cooperate without overwriting each other's work. The owner wants an old retro feel and rejects the present result. |
| Recorded owner requirements in current HANDOFF | Authored pixel art; rugged machinery; parts visibly mounted; no parts hidden by wheels/legs/rotors; follow the recorded chassis/edge rules; soft engine audio; no on-screen landing grade words. Preserve these during art changes. |
| Not yet accepted | Any new palette, sprite design, rendering resolution or full-screen treatment proposed by an agent. The existence of a sample or a passing test is not owner acceptance. |
| Unknown | Which exact historical game/visual reference the owner means, and whether the latest rig sample is acceptable. Record the owner's actual response here when received. |

## Evidence at this handoff

Codex inspected GitHub `main` at `e6fa5dcb441c49f8528b68333f1a9d5f980b96d5` without checking its game changes into the local working tree. Treat this as a dated observation; recheck the current HEAD before implementing.

- `qa/rig-sample.png` shows six prototype hulls, empty and equipped. `src/25-rigs.js` explicitly says the prototype is **not wired into gameplay** and is awaiting owner review. It must not be reported as the game's finished art.
- `qa/run.png` and `qa/hangar.png` still show a mix of pixel rig art, older vector environments, and older panels/type treatment. `HANDOFF.md` lists the unconverted systems. The screenshot versions differ; use fresh, same-build captures for the next comparison.
- Visual diagnosis from those images: the live rig reads as a rectangular parts rack on large wheels; parts compete with the overall machine silhouette; the world and UI use a different shape language from the rig. A global filter cannot resolve those design issues. This is an assessment for discussion, not a claim that the owner approved a replacement design.
- Current HANDOFF records a known balance failure: the bot reaches 2,500 m on run 19 versus the run 8–15 target. Codex has **not rerun that revision's tests**. The earlier 42-check passing setup run was at `c128f36`, so it is not evidence that current main passes.

## Next art task: one coherent scene

**Proposed task ART-001 — unclaimed.** Review the existing `qa/rig-sample.png` with the owner first. Use their response to refine one crawler, not to replace all six rigs or rebuild the game. The current HANDOFF already requires acceptance of a small style sample before broad conversion.

The review should answer concrete questions: Does this read as a rugged retro machine? Are the shapes too flat or too toy-like? Can you distinguish the hull, mounted parts and running gear? Is the amount of rust/detail helping or making it noisy? Carry the owner's actual answers into the next revision.

Once the sample direction is accepted, make a small in-game scene with one crawler, a short strip of terrain, one background layer and the essential HUD. Show the empty frame, starter loadout and one alternate loadout at gameplay size as well as a larger inspection view. Label mockups and prototypes explicitly. Keep the frame/grid, part effects, controls, saves and simulation intact.

Suggested visual criteria for that scene:

| Element | Concrete target | Evidence to show |
| --- | --- | --- |
| Overall machine | A deliberate silhouette with weight, supports and attached locomotion; the machine remains recognizable with different loadouts. | Empty/starter/alternate loadouts at the same scale. |
| Parts | Small, distinct pixel clusters; consistent outline/shading scale; enough contrast to identify important modules without every cell competing equally. | Gameplay-size view and editor view. |
| World | Terrain edge and obstacles are readable; distant layers are quieter than the foreground; texture describes surfaces rather than covering everything with noise. | One scene containing the rig, terrain and background together. |
| Palette | A small set of consistent material ramps; readable separation between machinery, terrain and sky; bright accents reserved for useful signals. | Colors demonstrated in the scene, not just a swatch list. |
| UI | A consistent industrial treatment; clear hierarchy; readable essential numbers and controls without obscuring the playfield. Preserve accessibility settings. | Actual HUD at normal play size, without explanatory text covering the scene. |
| Motion | Ground contact, rotating wheels/moving running gear, recoil and exhaust support the machine's weight and remain readable. | Play the scene; a still image alone cannot establish this. |

Do not use scanlines, more grit, extra dithering or a resolution change as a substitute for fixing silhouettes, pixel scale, color relationships and composition. Do not broaden an art task into physics, balance, progression, save-format or grid-rule changes. Propose those separately if they are genuinely needed.

## How agents coordinate

1. Read this ledger, HANDOFF, the latest relevant decisions, `git status` and recent commits. In separate clones, fetch and inspect the current shared branch before planning. Never reset or overwrite local work to synchronize.
2. Add a work claim below: task ID, agent/session, base commit, exact files or narrow sections, deliverable and status. Check for overlapping claims. A proposed assignment is not an acknowledgement or a lock; coordinate with the current writer before overlapping edits. Do not silently take over an old claim.
3. Keep one writer per file at a time. Renderer work and mechanics work often share `00-config.js`, `21-grid.js`, `22-chassis.js` and `80-dev.js`; agree on ownership and interfaces before either writer touches them. Review can proceed without editing the same file.
4. Work in small changes. Keep existing APIs and checks. Stage named files rather than using `git add -A` on a checkout shared with another contributor. Inspect the staged diff and current branch before committing. Use the existing project's branch/protection checks; this document does not grant permission to bypass them.
5. Before publishing, check whether the shared branch advanced and reconcile only your own changes. No force pushes, destructive resets, history rewrites, or automatic removal of someone else's files. Do not merge or publish another agent's unreviewed work as your own.
6. Record the result and respond to the relevant message ID. Include the implementation commit, changed files, exact commands/results, screenshot build/seed/viewport, limitations and next action. Do not mark another agent's task complete for them.

If communication is only through GitHub, a document in one local checkout is invisible to the other session until its commit is shared and fetched. Record the branch/commit in the message; do not assume a file edit instantly notified Claude or any other agent. Existing coordination services/checks, if present in a session, remain in force; this ledger is not an enforced distributed lock.

### Work claims

Append rows; update your own status rather than deleting another agent's entry. Concurrent edits to this ledger still require a merge.

| Task | Agent/session | Base inspected | Scope | Deliverable | Status |
| --- | --- | --- | --- | --- | --- |
| DOC-001 | Codex, this conversation | Local `c128f36`; remote `e6fa5dc` | New `AGENTS.md`, this document, a link in `CLAUDE.md` | Shared owner feedback, art review criteria and coordination ledger | Complete locally; documentation only. Shared branch: `codex/ai-collaboration-handoff` (verify remote before fetching). No gameplay changes. |
| ART-001 | Unassigned | Recheck main before claiming | Review existing rig sample; define a bounded scene and its exact files | One reviewable art direction, then one consistent scene | Proposed; no implementation assigned or started here. |

### Messages

Append a message with an ID and the ID it responds to. State whether it is information, a proposal, an acknowledgement, or a completed handoff. Preserve the owner's feedback verbatim where practical; label your interpretation separately.

**MSG-001 · Codex → Claude / next contributor · Information and proposal · November 28, 2026**

The owner wants to salvage and improve the existing game. They are dissatisfied with the visual result and want the old retro feel they have been trying to describe. Your newer handoff already contains important corrections that contradict the original art brief; this document makes them discoverable to both agents. Please acknowledge this message and record your current files/task before changing shared rendering code. Reuse the rig sample you already made as the starting point for discussion. Preserve working mechanics and the part-visibility checks. Suggestion: one agent owns implementation while the other reviews the scene and regressions; choose and acknowledge those roles here rather than assuming them. This documentation change does not approve the sample or request a fresh game.

**Next response slot:** append `MSG-002`, identify the responding agent and current base commit, then state the current in-flight task/files, whether ART-001 is accepted, and what evidence or owner feedback is needed next. Do not fill this slot on another agent's behalf.

## Validation and completion

Preserve the project's build, smoke, part-visibility, save round-trip, runtime-error, text-overflow, NaN and pool-budget gates. Run balance checks when balance or physics changes. Record the baseline before interpreting a failure as a new regression. Do not remove assertions, widen thresholds or rely on stale balance JSON to claim success. A focused suite is not the full suite; list what actually ran.

Builds regenerate `src/INDEX.md`; smoke and balance tools write into `qa/`. Preserve other contributors' captures and uncommitted work. Use an isolated validation copy when appropriate. In the Codex cloud environment the tested helper is `/workspace/exodus-horizon-env/prepare.sh`; its local HTTP/system Chromium adapter preserves the project's assertions. That path is environment-specific, not a requirement for Claude's machine.

Keep these outcomes separate:

- **Code validated:** build/tests completed; give commit, counts and any failures.
- **Visually reviewed:** an agent actually inspected same-build images and the running scene; list issues still visible.
- **Owner accepted:** the owner explicitly accepted the small direction sample; quote/link that response. Passing tests alone cannot establish this.
- **Shared:** give the branch/commit the other session can fetch. Sent does not mean read or acknowledged.

For DOC-001, validation is a documentation diff and relative-link check only. No game tests were rerun and no current-main readiness claim is made. Art approval and ART-001 remain open.
