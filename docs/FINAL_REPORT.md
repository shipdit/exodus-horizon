# EXODUS: HORIZON — Final report (v0.9.0)

## What is in the game

An original sidescrolling mech-crawler / burst-glide distance game in one self-contained HTML file (about 420 KB, no network calls, no external assets, synthesized sound only).

- **The run.** Launch off the hangar deck, drive and glide across procedural dunes, land along downslopes to keep speed, manage fuel, heat and capacitor, fight autonomous machines with auto-turrets, siphon tankers, dock at outposts, and get as far as you can.
- **Six rigs**, each a hand-drawn pixel hull you build onto with blocks: Dune Buggy, Tracked Crawler, Hover-Skiff, Strider (big legs, charged leap), Glider, Gyro. 37 parts, adjacency synergies, per-part damage and repair.
- **Six cockpits you choose and place** in each rig's cockpit bay, every one a different shape, size and job: Driver's Cab, Scout Bubble, Bunker Cab, Gunner's Nest, Command Bridge, Dart Canopy.
- **Five acts** with their own sky, palette and hazards: thermals, glass-flat heat, chasms with winch rescue, geysers, EM storms, and an endless Act V with tiers and six mutators.
- **Four bosses** that block the road at 2,500 / 5,000 / 7,500 / 10,000 m: The Iron Bulwark, Cinder Colossus, Rift Dreadnought, The Citadel Wall. Three telegraphed attacks each, a weak point tied to a mechanic, and damage that persists between runs. Breaching one unlocks a drop beacon, a chassis and a part.
- **Progression.** Five resources, 12 upgrade lines, the Salvage Market (blueprints, Mk II/III, one-run boosts, paint chips), 24 contracts, distance milestones, 20 feats, Hall of Fame.
- **Cockpit and options.** Three HUD presets, three gauge tiers, a pull-cord for Steam Blowoff, HUD scale, shake strength, REDUCE MOTION, REDUCE FLASHES, LOW GFX, three colourblind palettes, volume sliders, save Export / Import / Reset.
- **Look.** Native 640×360 pixel art, upscaled with hard pixels: rusted, bricky, war-torn. 11 paints, 3 finishes, one secret paint.

## How to play

Open `dist/index.html` in a desktop browser (build it with `python3 tools/build.py`). The title screen has a HOW TO PLAY card.

| Key | Does |
| --- | --- |
| W / Up | Throttle (a quick tap toggles cruise; C also toggles) |
| S / Down | Brake; in the air, dive and slam; hold to stop at an outpost and dock |
| Space | Jump-jets; hold in the air for thrust (Strider: hold to charge a leap) |
| A / D | Pitch in the air |
| 1 / 2 / 3, Q / E | Fuel mix: Eco, Standard, Nitro |
| F, or drag the cord | Steam Blowoff when charged |
| Click | Harpoon a tanker or drone; click a part on the HUD map to repair it first |
| Esc / P, M | Pause, mute |
| Hangar | Click a block, click a socket; R rotates; Space launches |

`?dev=1` unlocks everything; `?seed=N` fixes the world; F1 shows the debug overlay.

## Pages link

**Not deployed yet.** The release (tag `v0.9.0`, GitHub Release, one Pages deploy) is prepared but waiting for the owner's go-ahead, because it is public and cannot be undone (tags are never deleted) and the owner has not yet seen the finished art. To release: run the "Release" workflow manually with `tag = v0.9.0` and `ref = main`. Tag pushes from this session are refused by its git proxy (HTTP 403), so the workflow creates the tag on the server.

## Test results

- `node tools/smoke.cjs`: **105 of 106 checks pass; one known failure** (the bot first reaches the Act I boss on run 7, the gate requires 8–15), in headless Chromium at 1280×720, with zero console errors, zero text overflows, no NaN, pool caps and hit-stop budget respected.
- Gates covered: boot; 60 s scripted run; launch, end states, restart; grid synergies; parts never hidden by wheels, rotors or tracks; mouse editing and save round-trip; 90 s combat run; economy, market, contracts, summary; balance pacing; every act runs 30 s; chasm winch rescue; a maxed rig breaches each boss within 120 s (8 / 31 / 100 / 94 s); boss damage persists and breach unlocks; every setting toggles, persists across a reload and works; REDUCE MOTION measures zero shake, jitter, zoom, squash and cord swing; pull-cord fires the blowoff; gauge tiers; every part unlocks, fits and changes the rig (37); every market item can be bought (119); paints and finishes change the rig; feats; elites; easter eggs; how-to card; frame time; and nothing floats (about 400 rig poses across loadouts and finishes, plus 86 boss, machine and prop sprites, each verified to be one connected piece).
- Performance: about 3 ms of update plus render per frame in the heaviest scenes (software rendering).
- Balance bot (`qa/balance.md`, seed 7, 24 runs): first run 604 m; first meets the Bulwark on run 7 and breaches it on run 11; Colossus run 13; Dreadnought run 15; Citadel run 17.

### Not checked

- **Nobody has played it by hand.** Every result above comes from scripted policies and automated checks.
- **Audio has not been heard.** The engine and effects were rewritten after the owner's feedback, but only for errors, not by ear.
- Only headless Chromium was used. Firefox, Safari, real GPUs, high-DPI screens and long sessions are untested.
- No touch or gamepad input.
- The Pages deploy and the release workflow have not been run.

## Known issues

- Late-game pacing is faster than the brief's "about 3 hours to the Act IV boss": after the cockpit change the bot breaches the last boss on run 17, and bosses II–IV fall within 1–3 visits to a strong rig.
- The bot's first run is 604 m against a 350–600 m target, and it first reaches the Bulwark on run 7 against the brief's run 8–15 (the breach, run 11, is inside the brief's 8–12). That gate fails and has been left failing; see DECISIONS.
- The optional regulator console was not built.
- The boss WARNING intro plays over live action instead of pausing, so there is nothing to skip.
- Phase tags (`phase-0` … `phase-8`) exist only in the session's local clone because tag pushes are refused.
- The owner asked for a look "like Synergon"; that reference was never identified. On November 28 the owner said the current art direction is unacceptable; see `docs/AI_COLLABORATION.md`. Only the first rig sample was ever accepted ("we can build off that"), and the rigs have changed since.
- In the Cockpit preset the dash covers the bottom 100 px of the view.
- The "nothing floats" check covers rigs and baked sprites. Particles, projectiles, pickups and telegraph markers are effects and are not covered by it.

## Five best next ideas

1. **A hands-on tuning pass** with a real player: launch feel, landing forgiveness, boss attack timings and audio levels are the things a bot cannot judge.
2. **Boss second phases**: at half health each boss changes its attack set, so late fights last longer without just adding hit points.
3. **Rig-specific challenges**: contracts and Act V mutators that favour one chassis (leap gaps for the Strider, thermal chains for the Glider).
4. **Daily seed with a ghost**: one fixed world per day and a replay of your best run to race.
5. **Touch and gamepad controls**, so it plays on phones and with a controller.
