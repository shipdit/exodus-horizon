# Changelog

## Unreleased — Buggy suspension
- The Dune Buggy's wheels now hang from swing arms pivoted on frame brackets, with coil-over shocks from the frame to each arm, drawn where they can be seen.
- The body settles on its springs when it lands and the wheels droop when airborne (off under REDUCE MOTION).
- The buggy has wheel housings: arches cut into the frame, a dark liner behind each tyre, painted fender panels with mud flaps, and a body sill between the wells.

## 0.9.0 (follow-up) — Cockpits you choose and place
- Every rig has a cockpit bay: a 3×2 block of ◆ sockets at the front of the hull.
- The cockpit is now a block. Six types, each a different shape, size and job:
  - Driver's Cab (2 wide): +6% torque, +20% Drive HP.
  - Scout Bubble (1 block): +30% Telemetry, +50% pickup reach, thin glass; leaves five bay sockets free.
  - Bunker Cab (2×2): cockpit takes 35% less damage, every block +15% HP, −6% top speed.
  - Gunner's Nest (2 tall): a pintle gun fires from the cockpit; all turrets +15% fire rate.
  - Command Bridge (L): supplies 25 W, synergies 25% stronger, repairs 30% faster.
  - Dart Canopy (3 wide): +8% top speed, +20% glide lift, 10% less air drag.
- The Cab and the Bubble are owned from the start; the others are blueprints in the Salvage Market.
- Hangar: a CAB tab lists cockpits. Pick one and click the bay to swap; blocks in its way are stowed. Bay sockets the cockpit does not use take ordinary blocks.
- A rig always keeps one cockpit; if it reaches 0 HP the run is WRECKED. It can be hit directly now, at half damage.
- Older saves keep their blocks and gain the Driver's Cab.
- Balance: tank blueprints cost more, stacked identical tanks hold 22% less each, the three core upgrade lines cost about 12% more.

## 0.9.0 (follow-up) — Nothing floats
- Crawler: the track unit is bolted into the hull floor (it used to hang under it with a gap).
- Glider: the wing stands on two pylons with a cross brace; the nose gear strut starts inside the fuselage.
- Gyro: main rotor blur is a solid disc line through the hub; the tail rotor has a solid guard ring.
- Skiff: lift glow no longer sheds stray pixels when the craft tilts.
- Bosses and props: rust no longer lands in mid-air beside sloped edges; Dreadnought lift pods join the hull; wrecks drop detached debris; drone rotors have masts; the zeppelin prop has a hub; the outpost pump is piped to the gantry.
- HUD: the Steam Blowoff cord hangs from a bracket on the top edge of the screen instead of from empty sky.
- New test gate scans about 400 rig poses and 86 sprites for any detached group of pixels.

## 0.9.0 — Phase 8: Polish
- HOW TO PLAY card: shown once before the first deploy and from the title screen.
- Title screen buttons for How to Play, Settings and Hall of Fame.
- Final balance pass (feat reward lowered, outpost fuel and tank stacking from Phase 5 kept).
- Test suite at 96 checks; final report in `docs/FINAL_REPORT.md`.

## 0.8.0 — Phase 7: Content
- Paint shop in the hangar: 11 paints, three finishes (Scrap-Rigged, Mil-Spec with panel lines and stencils, Prototype with glow seams and a chrome rim light).
- 20 feats, shown with their dates in the Hall of Fame; each pays 5 Telemetry.
- Every elite machine has an extra trick: raiders lob pop-shells, tankers shed mines, drones weave, zeppelins bomb, mines creep, mortars fire pairs, barricades bite back, latchers chew faster, spires fire both bands.
- Easter eggs: hold T in the hangar, FLOW ×10 pilot cut-in, a secret paint behind a famous code, a giant in the ruins that waves once, a faded billboard at 1,985 m.
- Automated audits: every part has an unlock path, fits a rig and changes it; every market item can be bought.

## 0.7.0 — Phase 6: Cockpit and feel
- HUD presets: Classic, Minimal and a Cockpit dash with RPM, manifold PSI, fuel flow, slope and capacitor instruments plus a wattage bar.
- Three gauge tiers unlocked by Siphons & R&D (levels 4 and 8): analog brass dials, mil-spec digital, holographic rings.
- Overhead pull-cord on a spring pendulum: drag it past the detent (or press F) to fire Steam Blowoff. It swings with the rig and rattles when charged.
- RPM resonance: the dash buzzes at high revs and on Nitro.
- Settings and accessibility: HUD scale 75–125%, shake 0–150%, REDUCE MOTION, REDUCE FLASHES, LOW GFX, three colourblind palettes, four volume sliders, mute; Export / Import save text, Reset Save with confirm.
- Hall of Fame: top 10 runs, records, boss progress. Settings and Hall of Fame are on the title screen, the hangar and the pause menu.

## 0.6.0 — Phase 5: The world
- Four bosses block the road at 2,500 / 5,000 / 7,500 / 10,000 m: The Iron Bulwark, Cinder Colossus, Rift Dreadnought, The Citadel Wall. Each has three telegraphed attacks, a weak point tied to a mechanic, a scarred HP bar and damage that persists between runs.
- WARNING hazard-stripe arrival, breach hit-stop + slow motion + act title card, drop beacons (pick the drop point in the hangar), boss unlocks (Hover-Skiff + Railgun, Strider + Cryo Core, Gyro + Isotope Heart).
- World hazards: chasms with winch rescue, thermal vents, geysers, EM storms, Latcher Trucks, Storm Spires, Act V tiers with six mutators.
- Pixel art everywhere: resource icons, market awning and vendor redrawn; landing wording no longer uses grades.
- Balance: outpost fuel fades per stop, stacked identical tanks hold 12% less each, later bosses have more HP.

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

## Phase 2 — Hangar and grid
- Hangar scene: bay, lift pad, crew bots, pilot cam, parts bay, live stats, synergy and warning readouts.
- Grid editor: click or drag parts, R rotates, red invalid cells with a one-line reason, right-click stows.
- All 4 chassis with their own grids, undercarriages and modifiers.
- 37-part catalog with bespoke cel-shaded art; 10-part starting kit.
- Adjacency synergies, power budget, per-part HP, lane damage, nanite repair, tank ruptures.
- The mech in the run is baked from the actual grid build.
- Save/load round-trip, `__EH.hangar` test API.

## Phase 3 — Combat
- Auto turrets with lead targeting, pooled projectiles and brass casings; tesla chains, beams, plasma cones, mortars, flak, rail.
- Act I machines: Sand-Skiff Raider, Tanker-Crawler, Supply Drone, Thermal Zeppelin, Proximity Mine, Trench Mortar (telegraphed arcs).
- Siphon Harpoon with click-to-lock and auto-lock; outposts (brake to dock: refuel + repair).
- Loot pickups with magnet radius; kill combos; ram and Meteor Slam damage.
- Per-part damage in the run, degradation, nanite repair with click priority on the mini grid map.
- Distress effects: steam, sputter, klaxons, bleeding crude, electric arcs, smoking wrecks.

## Phase 4 — Progression (plus owner-directed overhauls)
- Five resources with distinct icon shapes and colourblind palettes; 12 upgrade lines × 10 levels on the brief's cost/effect curves.
- Salvage Market with a reacting vendor bot: blueprints, Mk upgrades, one-run boosts, paint chips, KEEP one slot, Telemetry rerolls, always one affordable item.
- 24 contracts (three active), distance milestones with unlocks, run summary with a ticking reward breakdown, best-run ghost bar and a tip.
- `tools/balance.cjs` balance bot with greedy buying and an automatic loadout builder; `qa/balance.md`.
- Chassis overhaul: six bare-frame chassis with distinct grid shapes, locomotion and handling; bricky plating grows on filled cells.
- Art overhaul: rugged retro pixel pipeline with a gritty steampunk palette.
- Roadside scrap and crude barrels, Scrap Barricades, over-speed drag.
