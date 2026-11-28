# Changelog

## Phase 0 — Scaffold
- Build pipeline (`tools/build.py`), generated source index, smoke test, release workflow.
- Core modules: config, util (RNG, fitText, cel helpers), input, procedural audio, save with migrations, UI widgets.
- Title screen with version stamp.

## Phase 1 — The toy
- Seeded dune terrain with biome crossfade hooks, launch deck and kicker ramp.
- Dune Buggy physics: throttle, Auto-Cruise, brake, trim, Jump-Jets, thrusters, dive / Meteor Slam, fuel mixes, heat and overheat lockout, capacitor, Steam Blowoff charge.
- Tangent landings (PERFECT / GOOD / OK / ROUGH) with chain, telemetry and stamps.
- Camera with look-ahead and speed/altitude zoom, trauma shake, hit-stop budget, pooled particles, sand wake.
- Procedural audio: engine, landing chimes, jets, slam, klaxon, steam, lever, optional music pulse.
- Launch sequence (3 switches, manifold needle, lever), STALLED / WRECKED, run summary, instant relaunch, pause menu.
- Test bot policy and `__EH.sim.runHeadless`.
