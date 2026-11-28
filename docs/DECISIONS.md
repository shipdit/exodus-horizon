# Decisions

One line each, with why. Newest at the bottom.

## Phase 0
- **Work on `main`, mirror to the session branch.** The brief pre-approves committing and pushing `main`; the session branch `claude/practical-pasteur-3tpsxy` gets the same commits so the session UI shows the work.
- **`src/INDEX.md` is generated** by `tools/index.py` on every build, so it can never go stale.
- **Build syntax-checks with `node --check`** before writing `dist/index.html`: catches typos before a browser launch.
- **Added `05-ui.js`** (immediate-mode widgets) to the suggested module list: hangar, market and menus all need the same buttons/sliders.
- **fitText overflow = truncation.** Shrinking and wrapping are fine; only a string that still had to be cut with "…" counts in `state.debug.textOverflow`.
- **fitText shrinks before wrapping** unless `wrap:true` is passed (paragraph boxes), matching the brief's order.
- **Release workflow uses only first-party actions and the `gh` CLI**, with `configure-pages` `enablement: true` so the first deploy can turn Pages on itself.
