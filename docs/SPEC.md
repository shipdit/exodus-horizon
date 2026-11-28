# EXODUS: HORIZON — Fable Build Brief

Nov 28, 2026 · @Seth

This is the complete, self-contained brief for building EXODUS: HORIZON unattended in one session. Read it all once, then execute Section 2.

## 1. Mission, authority and locked decisions

You are building EXODUS: HORIZON, an original sidescrolling mech-crawler and burst-glide distance game, from an empty repo to a deep, fun v0.9 in one unattended overnight session. The owner is asleep and has given you full authority to decide, build, test, commit and push. Fun comes first: a run must feel great before any economy exists, and every phase ends playable.

### Pre-approved (do it, never ask)

- Create, edit and delete any file in this repo.
- Commit to `main` and push `main` plus tags after every phase.
- Make every design decision this brief leaves open, logging each in `docs/DECISIONS.md` with one line of why.
- Simplify or cut a feature that blocks progress, logging it as a known issue.
- One GitHub Pages deploy at the very end, by pushing tag `v0.9.0`.

### Never

- Stop to ask a question or wait for a reply.
- Force-push, rewrite history, or delete branches or tags.
- Add runtime network calls, external images, fonts, libraries or CDNs to the game. Everything is procedural and inline.
- Use speechSynthesis or any text-to-speech. Sound is synthesized only.
- Commit `dist/`, `node_modules/`, videos or archives.
- Copy names, characters, art, music or levels from existing games. Genre inspiration is fine.
- Deploy to Pages before the end, or host any other test site.

### Locked decisions

| Decision | Locked answer |
| --- | --- |
| Platform | Desktop keyboard and mouse. 960×540 logical canvas, letterboxed and scaled to any window from 1280×720 to 2560×1440. Touch is out of scope |
| Look | Crisp 1980s mecha cel-shaded vector art: 2 px ink outlines, a flat fill plus one hard shadow tone and one highlight per surface, a warm desert world, cyan and amber telemetry accents |
| Pilot | One original pilot (goggles, scarf, helmet with a cyan visor), seen only in the hangar cockpit and in cut-ins |
| Enemies | All autonomous machines: drones, robot rigs, turrets. No people are ever harmed. Family friendly throughout |
| Boss damage | Persists between runs, saved |
| Audio | Procedural Web Audio sound effects plus an optional synth bass-and-arpeggio pulse; master, music and SFX sliders; M mutes |
| Repo | Public, `shipdit/exodus-horizon`, branch `main` |
| Fonts | System font stacks only, with a monospace stack for gauges |
| Version stamp | Bottom-left on the title and hangar: version, short commit hash, UTC build time |

## 2. Overnight execution protocol

Run Phases 0 through 8 back to back without waiting. Every phase ends committed, pushed and playable, so a stop at any point still leaves a working game on GitHub.

### The loop, every phase

1. Read `HANDOFF.md` and `git log -5` to confirm where you are.
2. Build the phase's features (Section 3).
3. Run `python3 tools/build.py`, then `node tools/smoke.cjs` and the phase's own tests. All must pass.
4. Open the 1× screenshots in `qa/` and look at them. Fix anything unreadable, clipped or ugly before moving on.
5. Update `HANDOFF.md` (done, next, known issues), `docs/DECISIONS.md`, `CHANGELOG.md` and `src/INDEX.md`.
6. Run `git add -A`, `git commit -m "Phase N: <summary>"`, `git tag phase-N`, `git push origin main --tags`. Retry a failed push up to 4 times with backoff (2, 4, 8, 16 s). If it still fails, keep working and push again at the next phase.
7. Start the next phase immediately.

### When something fails

- **A gate fails:** up to 3 fix attempts. Still failing: simplify or cut the feature to the smallest version that passes, record it under Known issues in `HANDOFF.md`, and move on. Never stall.
- **Pushing `main` is refused:** push the same commits to the branch this session was given, note it in `HANDOFF.md`, and keep going.
- **Pushing `.github/workflows/release.yml` is refused** (the GitHub App may lack workflow permission): move it to `docs/release.yml.example`, note in `HANDOFF.md` that the owner must add it, and continue.
- **The Pages deploy fails at the end:** read the error once, fix it if the cause is obvious, retry at most once, then report it.

### Resuming after an interruption

The session may stop on a usage limit or restart. When resumed by any message such as "continue": read `HANDOFF.md`, run `git status` and the smoke test, then carry on from the first unfinished item. Keep `HANDOFF.md` current enough that a fresh session could pick up with no other context.

### Working efficiently

- Keep `src/INDEX.md` listing every file with its functions and line numbers, and read narrowly from it instead of whole files.
- Look at each screenshot once per change. No videos.
- Playwright and Chromium are preinstalled: use `require('playwright')` and never reinstall them.

### Finishing

After Phase 8, write `docs/FINAL_REPORT.md` and post the same as your last message:

- what is in the game and how to play it;
- the Pages link, if the deploy worked;
- test results, and plainly what was not checked;
- known issues;
- the 5 best next ideas.

Then stop. Don't start open-ended polishing past Phase 8.

## 3. Phase plan and acceptance gates

Nine phases, toy first. Every gate is automated, and the smoke test grows with each phase so earlier features keep working.

**Phase 0: Scaffold.** `tools/build.py`, `src/build.json`, `tools/smoke.cjs`, `CLAUDE.md` (the rules in Section 4), `HANDOFF.md`, `docs/SPEC.md` (this brief, verbatim), `docs/DECISIONS.md`, `CHANGELOG.md`, `.gitignore` (`dist/`, `node_modules/`) and `.github/workflows/release.yml`.

- Gate: the build boots to a title screen with zero console errors.

**Phase 1: The toy.** Terrain with crossfade hooks, Dune Buggy physics, every control in Section 5, tangent landings, camera, trauma shake, hit-stop, particles, sand wake, core synth sounds, a basic launch lever, STALLED and WRECKED, the run summary and instant restart.

- Gate: a scripted 60 s run (seed 7) passes 300 m, lands at least one PERFECT, has no NaN anywhere, stays inside the hit-stop budget, and averages under 6 ms of update plus render per frame.

**Phase 2: Hangar and grid.** The hangar scene, all 4 chassis, the grid editor (drag, rotate with R, invalid cells in red, placement rules), the 10-part starting kit, adjacency synergies, the per-part HP model, save and load.

- Gate: parts placed through `__EH` produce the expected synergy stats, and a save, reload and compare round-trip is identical.

**Phase 3: Combat.** Auto turrets with lead targeting, pooled projectiles and casings, the 4 Act I enemy types, the Siphon Harpoon, outposts, per-part damage, degradation, nanite repair and distress effects.

- Gate: a 90 s scripted run kills at least 5 enemies, drains at least 1 tanker, never exceeds a pool cap and logs no NaN.

**Phase 4: Progression.** All 5 resources, the 12 upgrade lines, the Salvage Market, blueprints and Mk levels, contracts, milestones, the reward breakdown on the run summary and `tools/balance.cjs`.

- Gate: the balance bot (Section 8) reaches the Act I boss on run 8–15 and cannot reach it on run 3. Every resource has something to spend it on.

**Phase 5: The world.** Acts I–V biomes, chasms with winch rescue, thermals and geysers, EM storms, Latchers and Storm Spires, all 4 bosses with persistent damage, drop beacons, and Act V tiers and mutators.

- Gate: a dev jump to each act runs 30 s error-free, and a maxed dev rig beats each boss within 120 s.

**Phase 6: Cockpit and feel.** The 3 HUD presets and 3 gauge tiers, cockpit instruments, the overhead pull handle, Steam Blowoff, RPM resonance, the accessibility drawer and the Hall of Fame.

- Gate: every option toggles, persists across a reload and works. Under REDUCE MOTION, shake, jitter, zoom and squash all measure zero.

**Phase 7: Content.** The full parts catalog, 10 paints and 3 finishes, 24 contracts, 20 feats, elite enemy variants, every easter egg, and the optional regulator console.

- Gate: every part can be unlocked and placed and has a measurable effect, and every market item can be bought.

**Phase 8: Polish and ship.** Tune from `qa/balance.md`, a performance pass with the LOW GFX suggestion, the title screen and a how-to-play card, the full test suite, final screenshots, `docs/FINAL_REPORT.md`, then tag `v0.9.0` and push.

- Gate: the full suite passes and the Pages deploy runs once.

## 4. Engineering architecture and QA tools

The game is one strict-mode closure built from ordered modules into one self-contained HTML file. Copy these rules into `CLAUDE.md` in Phase 0.

### Build

- `src/build.json` lists the modules in order. `tools/build.py` wraps them in one `(function(){'use strict'; … })();` inside an HTML template with inline CSS and writes `dist/index.html`.
- The build stamps the version, short commit hash and UTC build time into the page.
- Suggested modules: `00-config`, `01-util` (RNG, math, `fitText`), `02-input`, `03-audio`, `04-save`, `10-terrain`, `11-physics`, `12-camera`, `13-fx`, `14-juice`, `20-parts`, `21-grid`, `22-chassis`, `30-enemies`, `31-weapons`, `32-siphon`, `33-bosses`, `40-world`, `50-economy`, `51-market`, `52-contracts`, `60-hud`, `61-cockpit`, `62-menus`, `63-hangar`, `70-render`, `80-dev`, `99-main`.
- Every tunable number lives in `00-config.js`, grouped by system.

### Simulation

- Fixed 1/120 s steps with an accumulator (at most 5 per frame, then drop the backlog) and an interpolated render. Pause on `visibilitychange` and on Esc or P.
- Hit-stop counts simulation ticks. UI, audio and particle fades keep running through it.
- 1 m = 24 px at zoom 1. Draw everything camera-relative (x − camX); never translate the canvas by world-x.
- Game modes: `title`, `hangar`, `market`, `launch`, `run`, `summary`, `pause`.

### Performance

- Pools: 600 particles, 120 casings, 400 projectiles. When full, recycle the oldest.
- No `ctx.filter` and no `shadowBlur` inside draw loops. Bake parallax layers and static part art to offscreen canvases. Cap devicePixelRatio at 2.
- If the 95th-percentile frame time stays above 20 ms for 5 s, show a toast suggesting LOW GFX.

### Save

- `localStorage` key `exodusHorizon.v1` with a `schemaVersion` field and migrations. Wrap every access in try/catch; the game must run normally if storage is blocked.
- Save on hangar exit, run end and settings changes, never per frame. Settings has Reset Save (with a confirm) and Export/Import save as text.

### Text

Draw every on-screen string through `fitText(ctx, text, box)`: shrink to a 9 px minimum, then wrap, then truncate with "…". It counts overflows in `state.debug.textOverflow`, and tests require 0. No text ever spills past its sign, button or card.

### Dev and test hooks

- Seeded RNG (mulberry32); `?seed=N` reproduces a run.
- `?dev=1` unlocks every chassis, part, act and resource, and F1 toggles a debug overlay.
- `window.__EH = { state, step(n), input(obj), seed(n), dev: { gotoAct(n), grant(res, n), unlockAll() }, sim: { runHeadless(policy, seconds) } }`.

### QA tools

- `tools/smoke.cjs` runs Playwright headless Chromium at deviceScaleFactor 1. It loads `dist/index.html?dev=1&seed=7`, fails on any console or page error, drives the scripted inputs for every gate so far, checks for NaN, pool caps, the hit-stop budget and text overflow, and writes `qa/title.png`, `qa/hangar.png`, `qa/market.png` and `qa/run.png`.
- `tools/balance.cjs` plays headless simulated runs with a scripted policy and greedy buying, then writes `qa/balance.md`: runs to each boss, resources per run, and the most- and least-bought upgrades.
- Screenshots in `qa/` are overwritten each phase, so the repo holds only the latest.

### Release workflow

`.github/workflows/release.yml` triggers only on tags matching `v*` (never `phase-*`) and on manual dispatch with a `tag` input for rollback. It checks out the tag, runs `tools/build.py`, attaches `dist/index.html` to a GitHub Release, and deploys it to GitHub Pages.

## 5. Controls, physics and run states

Driving and gliding share one rigid-body model; every chassis is the same solver with different parameters.

### Inputs during a run

| Key | Ground | Air |
| --- | --- | --- |
| W / Up | Hold for throttle; release to coast (no fuel, −12 heat/s) | — |
| C | Toggle Auto-Cruise (a W tap under 180 ms also toggles) | Same |
| S / Down | Heavy brake; stop under 2 m/s for 1.5 s inside an outpost to refuel and repair | Dive / Meteor Slam: trade altitude for speed, or slam barricades and weak points for area crush damage with 45 ms hit-stop |
| A / D, Left / Right | Weight trim | Nose pitch: A flares fins to catch thermals; D aligns to a downslope |
| Space | Jump-Jets (costs 20 capacitor) | Lift and forward thrusters (drain 30 capacitor/s) |
| 1 / 2 / 3, Q / E | Fuel mix: Eco, Standard, Nitro (Q and E cycle) | Same |
| F, or drag the handle | Steam Blowoff when charged | Same |
| Mouse click | Lock the Siphon Harpoon on a tanker or drone; click a part on the HUD grid map to prioritise its repair | Same |
| Esc / P | Pause | Same |
| M | Mute | Same |

Other screens:

- **Hangar:** R rotates the held part. Hold T for 3 s for the transformation flourish (not Space, which launches).
- **Launch:** Space quick-primes and pulls (Section 6).
- **Summary:** Space relaunches, R restarts at the last drop point, H returns to the hangar.

### Fuel, heat and capacitor

| Mix | Burn at full throttle (units/s) | Heat per s | Effect |
| --- | --- | --- | --- |
| Eco | 0.6 | −6 | −20% top speed |
| Standard | 1.0 | +4 | Baseline |
| Nitro | 1.8 | +18 | +45% torque, speed and ram damage |
| Coasting | 0 | −12 | — |

Starting tank: 60 units. Glass Flats add +3 heat/s. Coolers multiply venting. The thruster capacitor runs 0–100 and regenerates 8/s on the ground.

### Vehicle and terrain

- Two spring probes (front and rear) on the terrain set the body angle; A/D adds pitch torque.
- Terrain: h(x) = Σ Aᵢ · sin(2πx / λᵢ + φᵢ) over 4 octaves, with a closed-form slope. Slopes stay ≤ 32° in Acts I–II. Biome parameters crossfade over 300 m.
- Chasms are a `gaps[]` list where the ground lookup returns null. Falling in triggers a Winch Rescue: −20% Drive HP, −40% speed, set back on the near edge.
- Rams and slams use swept segment-versus-box tests; at 40 m/s the mech moves 0.33 m per tick.

### Tangent landings

A landing only counts after ≥ 0.35 s of airtime. Δ is the angle between velocity and the ground tangent.

| Landing | Condition | Effect |
| --- | --- | --- |
| PERFECT | Δ ≤ 10° on a downslope | 100% speed kept, +8% boost, +25 capacitor, Telemetry 5 × (1 + 0.25 × chain) with the multiplier capped at ×3 |
| GOOD | Δ ≤ 20° | Speed × cos²Δ, chain kept |
| OK | 20° < Δ ≤ 35° | Speed × cos²Δ, chain reset |
| ROUGH | Δ > 35° | Bounce, −40% speed, hull damage 2 × (impact m/s − 12), chain reset |

### Run states

- **STALLED:** fuel 0 and speed under 0.5 m/s for 2.5 s.
- **WRECKED:** the Command Core reaches 0 HP.
- **OVERHEAT** at 100 heat is never fatal: 2.5 s throttle lockout, a forced steam purge and a klaxon.
- Nothing else ends a run. Both end states go to the run summary, and every resource collected is kept.

## 6. Launch, cockpit and mechanical feedback

The mech should feel like a heavy, temperamental machine: a tactile launch, gauges that react, and loud, readable distress.

### Launch sequence (hangar deck)

- Three priming switches (Fuel Pump, Capacitor Charge, Ignition Safety) are clicked in any order. Then the heavy Launch Lever is dragged down with the mouse or held with Space.
- A manifold pressure needle sweeps back and forth with a 1.2 s period over a green sweet-spot band 12% wide. Engine upgrades widen the band.
- Space on the launch screen quick-primes all three switches. A full launch takes at most 4 s; a quick-primed one at most 1.5 s, so retries stay fast.

| Pull | Result |
| --- | --- |
| PERFECT IGNITION | +35% launch speed, a full capacitor with +100% overcharge, 5 s Ignition Overdrive (no fuel burn, pillar-of-fire exhaust), +15 Telemetry |
| STANDARD | Baseline launch speed and a full capacitor |
| SPUTTER (early or late) | −25% launch speed, half capacitor, a smoky exhaust cough |

### Overhead pull handle and Steam Blowoff

- A striped pull-cord hangs in the upper-right safe zone on a 2D spring-damper pendulum. It swings with acceleration, braking and slams, and rattles and glows when charged. It is hidden in the MINIMAL HUD and static under REDUCE MOTION.
- Blowoff charge runs 0–100. It fills +1 per 10 m driven above 15 m/s, +1 per 5 heat vented, and +10 per PERFECT landing.
- At full charge, dragging the cord past its detent (or pressing F) gives +30% thrust for 3.5 s, vents 45 heat, and fires a close steam shockwave that knocks latched enemies off.

### Cockpit HUD preset

- Gauges: an RPM tachometer, a manifold PSI dial, a fuel flow meter (L/s), a reactor wattage bar, a slope inclinometer (degrees), the thruster capacitor arc, and a mini grid map showing each part's HP with live repair weld beams.
- Three gauge tiers unlock through upgrades: analog scrap dials, then mil-spec digital displays, then holographic rings.
- At high RPM or in Nitro, the bezel and dials jitter 0.5–2 px in sync with the engine sound. Off under REDUCE MOTION.
- Optional, Phase 7: a regulator console with a notched Manifold Cutoff slider and an Overdrive detent switch. An Auto-Governor runs it when untouched, with no penalty. Holding the needle in the green earns +15–25% fuel efficiency.

### Mechanical distress

- **Steam purges:** white pressurized jets and a pneumatic hiss when venting heat or using Blowoff.
- **Sputtering:** under 15% fuel, after a Sputter launch, or with a damaged engine: amber sparks, dark smoke puffs and irregular engine chugs.
- **Klaxons:** brass horns above 90% heat, on fuel starvation, or on an exterior breach.
- **Bleeding crude:** ruptured exterior tanks drip glowing amber trails into the sand wake.
- **Electric arcs:** damaged Volt parts and shields crackle with blue arcs.

## 7. Mech grid, parts catalog and damage

The grid is the heart of the game: placement is a spatial puzzle where front, rear, top and interior all matter, and a deep catalog keeps unlocking new builds.

### Chassis

| Chassis | Strengths | Grid start → max | Unlock |
| --- | --- | --- | --- |
| Dune Buggy / Half-Track | Fastest on flats and downhill, natural crest launches | 7×3 → 10×4 | Start |
| Treaded Crawler | Climbing torque, plows small barricades without slowing, heavy slams | 6×3 → 9×4 | 1,500 m milestone |
| Hover-Skiff / Aero-Frame | Low sand friction, long glides, rides thermals | 8×3 → 11×4 | Beat The Iron Bulwark |
| Multi-Legged Strider | Ignores rock drag, charged Hydraulic Leap, no landing penalty, IK legs (visual only) | 4×5 → 6×7 | Beat the Cinder Colossus |

### Placement rules

- Every grid has interior cells (i) and an exterior ring (e). The Command Core (2×1) sits fixed in the middle of the interior and cannot move.
- Interior parts go on interior cells; exterior parts go on exterior cells.
- Plows: front column only. Thrusters and afterburners: rear column only. Fins and wings: top row only. Turrets, siphons, armour and shields: any exterior cell.
- R rotates a part (x, y) → (−y, x), then normalises it. Invalid cells show red with a one-line reason.
- Adjacency is 4-neighbour edge sharing, computed once on leaving the hangar.

### Synergies

- Coolant next to a reactor or turret: +25% venting.
- Fuel tank next to an engine: +25% Nitro duration. Tanks on the exterior edge have a 12% chance per hull hit to rupture and leak 0.4 units/s until an outpost.
- Capacitor next to an energy turret: +20% fire rate. Next to a thruster: +20% thrust.
- Repair node next to any part: +50% repair on that part.

### Parts catalog (37 parts)

The numbers are starting points; the balance bot tunes them. Each part is drawn once, and finishes and paint apply on top procedurally. Every part upgrades Mk I → II → III in the Salvage Market, each Mk +20% to its main stat.

| Part | Shape | Slot | Effect | Unlock |
| --- | --- | --- | --- | --- |
| Rust-Bucket Engine | 1×2 | Interior | Baseline torque and speed | Start |
| Twin-Cam Hauler | 2×2 | Interior | +35% torque, −10% top speed | Market |
| Nitro Screamer | 1×3 | Interior | +40% Nitro power, more heat | Market |
| Turbine Howler | L | Interior | +25% top speed, +20% heat | 3,000 m milestone |
| Isotope Heart | 2×2 | Interior | +60% power; needs 2 adjacent coolers | Beat the Rift Dreadnought |
| Jerry Can | 1×1 | Interior | +15 fuel | Start |
| Drum Tank | 1×2 | Interior | +35 fuel | Market |
| Saddle Tank | L | Interior | +55 fuel | Market |
| Armored Cell | 2×2 | Interior | +60 fuel, never ruptures | Act II market |
| Bladder Tank | T | Interior | +90 fuel, ruptures at 25% HP | Act III market |
| Spark Coil | 1×1 | Interior | +20 W reactor power | Start |
| Volt Stack | 1×2 | Interior | +50 W | Market (Volt Cores) |
| Fusion Puck | 2×2 | Interior | +120 W, more heat | Act III market |
| Radiator Fin | 1×1 | Interior | +15% venting | Start |
| Coolant Loop | 1×3 | Interior | +35% venting; counts as adjacent to every part it touches | Market |
| Cryo Core | 2×2 | Interior | +70% venting, half the heat from Nitro | Beat the Cinder Colossus |
| Cap Bank | 1×1 | Interior | +25 capacitor | Market |
| Supercap Rail | 1×3 | Interior | +60 capacitor, +50% regeneration | Act II market |
| Nanite Hive | 1×1 | Interior | +100% repair rate | 2,500 m milestone |
| Weld Drone Bay | 2×2 | Interior | A drone repairs the most damaged part first | Act III market |
| Pea Shooter | 1×1 | Exterior | Light autocannon | Start |
| Twin Autocannon | 1×2 | Exterior | Double fire rate | Market |
| Flak Burster | 2×2 | Exterior | Anti-air bursts | Market |
| Railgun | 1×3 | Exterior | Slow piercing shot | Beat The Iron Bulwark |
| Tesla Coil | 1×1 | Exterior | Chains to 3 targets | Market (Volt Cores) |
| Lance Laser | 1×3 | Exterior | Continuous beam, builds heat | Act II market |
| Mortar Pod | 2×2 | Exterior | Arcing shells over ridges | Act II market |
| Plasma Thrower | L | Exterior | Short cone; melts latchers | Act III market |
| Siphon Harpoon | 1×2 | Exterior | Drains tankers and drones | Start |
| Ram Plow | 1×2 | Front | Ram damage, fewer bounces | Market |
| Booster Thruster | 1×1 | Rear | Air thrust | Start |
| Afterburner Pod | 1×2 | Rear | Strong thrust, capacitor-hungry | Market |
| Aero-Fin | 1×2 | Top | More glide lift | Market |
| Glider Wing | 1×3 | Top | Much more glide, −5% ground speed | 2,000 m milestone |
| Armor Plate | 1×1 | Exterior | +40 HP, shields its neighbours | Start |
| Shield Projector | 2×2 | Exterior | Regenerating shield arc that absorbs hits first | Act II market |
| Magnet Coil | 1×1 | Exterior | +100% pickup radius | Market |

Starting kit (10 parts): Rust-Bucket Engine, 2 Jerry Cans, Spark Coil, Radiator Fin, Pea Shooter, Siphon Harpoon, Booster Thruster, 2 Armor Plates.

### Damage and repair

- Every part tracks hp/maxHp. A hit strikes the outermost exterior part on the impact side first. Interior parts take damage only once the exterior parts shielding them reach 0. Shield arcs absorb hits before anything else.
- The chassis has its own Drive HP pool, shown as a bar. Below 50%: −25% speed and torque. At 0: crawl mode, −60% speed, sparks, no high jumps.
- Fins and thrusters below 50%: −30% lift. At 0: no climbing in the air, a controlled descent back to the dunes.
- Turrets and siphons below 50%: −30% fire rate. At 0: offline until repaired to 25%.
- Nanites repair 2 HP/s spread over damaged parts, in priority order: the part the player clicked, then Drive, thrusters and fins, then everything else. Outposts restore every part to 100%, seal leaks and refuel.
- Latchers grab an exterior part and chew it until shot off, rammed off with Nitro, or blown off by Steam Blowoff.

## 8. Progression: upgrades, Salvage Market, contracts and unlocks

Every run should end with something to buy, something new to try, and a goal for the next run. All prices are shown up front, and nothing is a paid random draw.

### Resources, introduced in stages

| Resource | Sources | First appears |
| --- | --- | --- |
| Scrap Metal | All enemies, debris, barricades | Run 1 |
| Refined Crude | Siphoned tankers, barrels, outposts | Run 1 |
| Telemetry Data | Distance, airtime, PERFECT chains, launches, contracts | Run 1 |
| Volt Cores | Drones, zeppelins, spires | Late Act I |
| Isotope Slag | Act II+ veins, spires, bosses | Act II |

Costs in a resource not yet found show greyed with "?" as a tease.

### Upgrade lines (12 lines × 10 levels)

```latex
\text{cost}(L) = \text{base} \cdot 1.55^{L}
```

```latex
\text{effect}(L) = \text{max} \cdot \frac{1 - 0.82^{L}}{1 - 0.82^{10}}
```

The effect curve front-loads power, so early levels feel big. Set each line's base and max, then tune them with the balance bot.

| # | Line | Improves | Paid with |
| --- | --- | --- | --- |
| 1 | Grid Expansion | Grid cells up to the chassis maximum | Scrap |
| 2 | Suspension & Locomotion | Torque, speed kept on landing, Drive HP | Scrap |
| 3 | Aero-Fins & Jump-Jets | Lift-to-drag, pitch response, jet impulse | Scrap + Telemetry |
| 4 | Fuel Tanks & Plumbing | Tank capacity, rupture resistance | Crude + Scrap |
| 5 | Engine & Carburetor | Top speed, acceleration, Eco and Nitro efficiency, launch sweet-spot width | Crude + Telemetry |
| 6 | Fuel Alchemy | Unlocks blends: Nitro-Slurry, Cryo-Diesel, Bio-Scrap Converter (kills trickle in fuel) | Crude + Slag |
| 7 | Reactor & Power Grid | Wattage cap, synergy multiplier | Volt Cores |
| 8 | Cooling Vents | Passive venting, purge speed, shorter overheat lockout | Scrap + Volt Cores |
| 9 | Plows, Shields & Auto-Repair | Ram damage, part HP, nanite rate | Scrap + Slag |
| 10 | Kinetic Turrets | Damage, fire rate, range | Scrap + Telemetry |
| 11 | Energy Turrets | Damage, chain count, less beam heat | Volt Cores + Slag |
| 12 | Siphons & R&D | Siphon range and speed, Market slots (4 → 6), reroll discount, gauge tiers | Volt Cores + Slag + Telemetry |

### Salvage Market (the store)

- A hangar screen with a vendor bot (boxy body, face plate, two eyes, a work apron) that reacts with short animations when you browse and buy.
- 4 stock slots at first, 6 with R&D upgrades. Stock refreshes every time you return from a run, seeded by the run count.
- Stock types:
  - part blueprints: a permanent unlock with unlimited copies; the grid is the only limit;
  - Mk upgrades for parts you own;
  - one-run boosts, one per run and cheap: a +20 fuel can, an Overdrive Starter, a Scrap Magnet, an Armor Patch;
  - paint chips.
- Lock one slot to keep it through a refresh. A reroll costs Telemetry: 10, then +5 for each further reroll, reset on refresh.
- Stock leans toward parts that suit the current chassis and the deepest act reached, and always includes at least one affordable item.

### Contracts

- Three active contracts on a hangar board. Finished ones pay out on the run summary and are replaced. Rewards are resources and sometimes a blueprint.
- 24 contracts in rising tiers. Examples: land 5 PERFECTs in one run; siphon 40 crude; reach 1,800 m on Eco only; kill 3 enemies with one Meteor Slam; finish a run without overheating; chain a ×6 PERFECT; glide 150 m in one jump; chip 15% off a boss; cross outpost to outpost without damage; vent 300 heat with Steam Blowoff.

### Milestones, feats and records

- Distance milestones every 500 m pay a one-time reward, and some unlock parts or chassis (Section 7).
- 20 feats (achievements) with original names, shown in the Hall of Fame with the date earned.
- Hall of Fame: top 10 runs by distance, longest glide and best PERFECT chain.

### Run summary

A distance bar against your best-run ghost. Then each resource ticks up one source at a time with rising pitch: kills, siphon, distance, airtime, PERFECTs, contracts. Then contract progress, a new-unlocks banner, and one tip drawn from the run. Space relaunches, R restarts at the last drop point, H returns to the hangar.

### Pacing targets and the balance bot

| Milestone | Target |
| --- | --- |
| First run | 350–600 m, about 1 minute |
| Act I boss breached | Run 8–12, about 30 minutes |
| Act II reached | Around run 20 |
| Act IV cleared | About 3 hours |

`tools/balance.cjs` plays runs with a fixed policy: cruise on Standard, Nitro on uphills, pitch to land, slam when above a target height, siphon tankers in range. Between runs it buys greedily by best effect per cost. Tune the bases until the bot hits these targets.

## 9. World, enemies and bosses

Runs are continuous: each act's terrain flows into the next, and the act's boss blocks the road at the boundary.

### Acts

| Act | Distance | Biome and hazards | Boss |
| --- | --- | --- | --- |
| I | 0–2,500 m | Sun-Scorched Dunes: rolling dunes, thermal vents | The Iron Bulwark |
| II | 2,500–5,000 m | Glass & Ash Flats: fast glassy ground, +3 heat/s, lightning | Cinder Colossus |
| III | 5,000–7,500 m | Salt Crust & Rift Canyons: chasms, geyser updrafts | Rift Dreadnought |
| IV | 7,500–10,000 m | Scrap-Storm Badlands: EM storms scramble uninsulated turrets (±20° spread, 30% downtime) | The Citadel Wall |
| V | 10,000 m+ | The Endless Rift: tiers every 2,500 m | None |

- Outposts every \~700 m, plus one 150 m before each boss.
- Act V tier t = floor((d − 10,000) / 2,500) + 1: enemy HP × 1.18^t, damage × 1.10^t, density +8% per tier (capped at ×2), rewards × 1.15^t, and one mutator per tier from Low Gravity, Sandstorm, Glass Rain, Double Tankers, Night Run and Overclocked Enemies.
- Each act has its own sky, palette and time of day. Act V night tiers palette-cycle toward synthwave dusk.
- A spawn director spends a point budget per 100 m that rises with the act. At most 12 enemies are on screen in Act I and 20 in Act IV.

### Enemies (all autonomous machines)

| Enemy | From | Behaviour | Drops |
| --- | --- | --- | --- |
| Sand-Skiff Raider | Act I | Fast drone buggies that chase and ram | Scrap |
| Tanker-Crawler | Act I | Armoured fuel rig; siphon it before it dies | Crude |
| Supply Drone and Thermal Zeppelin | Act I | Sky lanes at 50–160 m; hitting one refills 40% capacitor | Volt Cores |
| Trench Mortar and Proximity Mine | Act I | Buried mines to vault with Jump-Jets; ridge mortars with red arc telegraphs (≥ 0.6 s); slam them to crush | Scrap |
| Latcher Truck | Act II | Grabs an exterior part and chews it until shot, rammed or blown off | Scrap, Volt Cores |
| Storm Spire and Arc-Node | Acts II and IV | Telegraphed horizontal lightning across a ground or air band | Volt Cores, Slag |

In Phase 7 every type gets an elite variant: gold trim, +80% HP, one extra trick and better drops.

### Bosses

- Each boss has 3 telegraphed attacks (at least 0.6 s of warning), a weak point tied to a mechanic, and an HP bar showing scars from earlier runs. Damage persists across runs.
- Arrival: a 1.5 s "WARNING" hazard-stripe letterbox intro, skippable.
- Breach: big hit-stop, slow motion, an act title card, a drop beacon unlocked and a large reward.
- A boss never soft-locks a run: stalling at one ends the run normally, and the damage dealt is kept.

| Boss | Act | Attacks | Weak point |
| --- | --- | --- | --- |
| The Iron Bulwark | I | Slag-plow charge, scrap volley, ground shockwave | The slag plow breaks to a Nitro ram; the radar core takes Meteor Slams |
| Cinder Colossus | II | Ash heat waves, molten globs, stomp | Glowing cooling vents open after each heat wave |
| Rift Dreadnought | III | Broadside cannons, drone swarm, shield dome | Gliding through the geyser updrafts above it strips its shield |
| The Citadel Wall | IV | Rampart cannons, EM pulse, latcher gates | Slam the rampart cannons, then Nitro-ram the gate |

## 10. Juice, art, audio, accessibility and easter eggs

Every big moment gets a defined hit-stop, shake, camera move, sound and effect, inside a strict freeze budget, and the whole game reads clearly at play size.

### Juice triggers

| Event | Hit-stop | Trauma | Camera | Audio | Effects |
| --- | --- | --- | --- | --- | --- |
| Turret shot | None | +0.02 | None | Click with random pitch | Brass casings bounce off the hull |
| Kill | 2 ticks, elites only | +0.15 | None | Ping that pitches up with the combo | Scrap burst, magnet pickup |
| PERFECT landing | None | None | Zoom out 6%, speed lines | Chime rising with the chain | "PERFECT ×N" stamp |
| PERFECT IGNITION | None | +0.3 | Punch in 5% | Roaring ignition chord | Pillar-of-fire exhaust |
| Meteor Slam | 45 ms | +0.6 | Punch in 4% | Sub boom | Dust ring, shrapnel |
| Steam Blowoff | None | +0.4 | Field-of-view kick | Hiss and horn | Steam shockwave ring |
| Boss breach | 90 ms, then 0.35× slow motion for 350 ms | +0.9 | Letterbox | Big stinger | White flash (soft under REDUCE FLASHES), act title card |
| Overheat | None | +0.1 | Red vignette pulse | Klaxon | Steam |
| Nitro shift | None | +0.05 | Field-of-view kick | Turbo whine | Exhaust flame grows |

Global rules:

- Shake = max × trauma², decaying 1.5 per second, at most 3° of rotation.
- Hit-stop budget: at most 22 frozen ticks in any 60.
- A struck enemy shakes; it is never frozen.

### Art direction

- 2 px ink outlines (#1E1A24); each surface gets a flat fill, one hard shadow tone and one highlight.
- Palette: sand #E8B96A, dune shadow #C98A4B, dusk sky #F7C77E → #E9785A → #5B4B8A, telemetry cyan #39E6F0, amber #FFB13B. SUNSET '85 magenta: #FF4FA3.
- The mech must read against sand: cool accents and a dark outline. At play size, keep near-black at or under 25% of the mech's pixels and bright accent at or above 5%.
- Four baked parallax layers: far mesas, ruins with fallen giant mechs, mid dunes, and foreground rocks and grass.
- Each part has one drawing; three finishes apply procedurally. Scrap-Rigged adds rivets, rust patches and mismatched plates; Mil-Spec adds panel lines and stencils; Prototype adds glow seams and a chrome rim light. 10 paint schemes swap through the same colour tokens.
- The hangar has a hydraulic bay, welding sparks when a part is placed, paint mist when a scheme changes, the pilot in the cockpit, and idle crew bots (boxy bodies, face plates, two eyes).

### Audio (all synthesized)

- Engine: layered oscillators with pitch following RPM, a purr at speed, a turbo whine in Nitro, chugs when sputtering.
- Effects: turret clicks, casing tinkles, kill pings that rise with the combo, PERFECT chimes that rise with the chain, a slam sub-boom, klaxons, steam hiss, lever clunks, switch clicks, UI ticks.
- Music: an optional bass-and-arpeggio pulse whose tempo rises with speed, in a different key per act.
- The AudioContext starts on the first input. At most 24 voices, at least 30 ms between repeats of one sound, and master, music and SFX sliders.

### Accessibility and options

All options persist:

- HUD presets: Classic, Minimal, Cockpit.
- HUD scale 75–125% and shake intensity 0–150%.
- REDUCE MOTION: no shake, zoom, jitter or squash, and the pull handle hangs still.
- REDUCE FLASHES: additive flashes capped at 35% alpha.
- Three colourblind resource palettes and LOW GFX.

### Easter eggs (80s mecha energy, all original)

- Hold T for 3 s in the hangar: a transformation flourish, with parts folding out and back to hydraulic hisses.
- A PERFECT ×10 chain: a diagonal pilot cut-in with speed lines and a synth stinger.
- The Konami code unlocks the SUNSET '85 paint: chrome, a magenta-to-cyan gradient and scanlines.
- Fallen giants in the ruins: stand still 10 s near one and it slowly raises a hand, once ever.
- A faded billboard at exactly 1,985 m.
- Boss arrivals get "WARNING" hazard-stripe letterboxing.
