# Art direction — shared draft for consensus

**Status: DRAFT v0.2 (v0.1 plus amendments A1–A9 from Grok and Codex, folded in by Claude on November 29). Not final.** It becomes v1.0 when Codex, Grok and Claude have each signed the table at the bottom (or the owner overrules). Until then nobody converts game art.

**Reference image:** [`qa/art-sample.png`](../qa/art-sample.png) (1280×720; a 640×360 scene at 2×). Source: `tools/art-sample.js`, rendered by `node tools/art-sample.cjs`. It is a still mockup, not the game.

## What the owner has said (verbatim)

| When | Words | About |
| --- | --- | --- |
| Earlier, on the first rig sheet | "That is much better- we can build off that" | `qa/rig-sample.png` only |
| November 28 | "Too flat, too pixelated on top of non-pixel graphics the game has no art direction." | The game as it is on `main` |
| November 28, after the sample | "I like that direction you posted the screenshots of better." | `qa/art-sample.png` |

Reading of the last line (interpretation, not the owner's words): the sample's direction is preferred over the current game. It is a go-ahead to agree a style from it. It is not approval of any conversion, and "better" is not "finished".

The owner also asked that all agents "come to a consensus on the art direction and style so everyone is on the same page". This document is where that happens.

Standing owner rules that any style must keep (from `HANDOFF.md`): authored pixel art, no filters; rugged, rusted, war-torn machinery; bricky, not rounded; a base hull you build onto with blocks; nothing floats; parts are never hidden by wheels, tracks, legs or rotors; every rig keeps a cockpit bay; no landing grade words; soft engine audio.

## The proposed rules

Each rule says what to do and how to check it in a screenshot. Numbers are taken from the sample; change them by amendment, not silently.

### 1. One light

- The light is the sun, upper left, for every object on screen: rigs, machines, bosses, props, terrain, HUD panels.
- Faces that point up or left are lighter. Faces that point down or right are darker. Forward faces of a rig (it drives right) are turned away from the light.
- One object sitting on another drops a one-pixel shadow down and right. Where a mass sits on a larger one, the ledge beside the shadow is lit.
- The light belongs to the world, not to the sprite (A5). A rig is lit for level ground. When it tilts on a slope or in the air its prelit sprite is rotated with nearest-neighbour sampling into the buffer; before any rig is integrated, compare it level and on both slope directions and add a second lit pose only if the rotated one reads wrong. Whole-number scaling applies to how the buffer is shown; it does not forbid camera zoom or body motion.
- *Check:* cover the sun; you can still tell where the light is from any single sprite.

### 2. Materials are ramps, not flat fills

Seven ramps, five steps each, dark to light. Shadows lean cool (toward blue-violet), lights lean warm (toward yellow). Draw with ramp steps only; no in-between colours, no alpha blending.

| Ramp | Use | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- | --- |
| OL | Painted hull (paint schemes swap this ramp) | `#181c20` | `#2a3528` | `#44532c` | `#6c7636` | `#a6a458` |
| ST | Bare steel | `#191a26` | `#363a4a` | `#5c6272` | `#8f96a2` | `#cfd3d6` |
| DK | Rubber, track, soot | `#0e0c14` | `#1b1922` | `#2b2833` | `#423e4c` | `#5f5a68` |
| RU | Rust, hot metal | `#2a1218` | `#5a221c` | `#8e3c1e` | `#bf6426` | `#e89a44` |
| BR | Brass; fuel and "amber" signals | `#3a2212` | `#724a16` | `#b07c20` | `#e0b63c` | `#fbe98a` |
| GL | Glass, coolant, energy glow | `#0c1c2e` | `#14465a` | `#2a8c98` | `#62d4d4` | `#d2fcf4` |
| SA | Sand, dirt, dust | `#2e1c2c` | `#5a3438` | `#8c5a40` | `#c08c52` | `#f0cc84` |

- Outline: one pixel of ink `#0e0b14` round the whole silhouette of anything in the play layer. Inside a sprite, edges are made with ramp steps, not ink lines.
- Step 4 is rare: top edges, corners that catch light, signal lights. If more than about a tenth of a sprite is step 4, it reads as plastic.
- On a painted hull the largest area is OL step 2. Step 3 is only the lit top edge and faces that point up; a side wall painted in step 3 looks like fresh toy paint (A2: in the sample's lower casemate step 3 covers 23% of the wall, which is too much).
- The six machine ramps stay the same in every act. Sky and ground are certified one act at a time (A4): the sample settles Act I only. Each other act, and the NIGHT RUN mutator, needs its own small sample with this same hull standing on it before it is drawn.
- The ramp check covers material surfaces. Three other groups of colours are allowed and are fixed lists, not free choice (A6): the HUD role colours in rule 7, the sky bands and background silhouette tones of the act, and the three-step smoke and dust tones. No other shades, and no alpha-blended in-betweens, anywhere.
- *Check:* sample any pixel of a machine, prop or terrain sprite; it is one of the 35 ramp colours or ink.

### 3. Form before detail

- Build a machine as a few lit masses first (hull, casemate, cupola, running gear). Each mass has a bright top edge, a side that falls off, and a face turned from the light.
- A mounted block is a small object standing off the hull, with its own lit top-left and a drop shadow. It is not an icon on a tile.
- In a run, socket symbols (◀ ▲ ▶ ◆) are hidden; they appear only in the hangar editor. *(Proposal; the owner has not ruled on this.)*
- A seam is a joint in the metal, not a border round every cell (A1). Draw a seam and two bolt holes only on an empty socket and where a mass ends. Where two fitted blocks share an edge there is no seam; flush blocks sit together on one plate with one drop shadow. The sample's casemate still shows a 12 px tile grid and must not be copied as it is.
- Hiding decoration must not hide information (A8): the HUD part map keeps its selected, damaged and repair-target cues and its click targets.
- Wheels are dished: lit rim on the light side, dish shaded the opposite way, raised hub.
- Wear is placed, not sprinkled: rust weeps under fittings, paint chipped on lit corners, dust caked low on the running gear and settled on ledges, in the ground's own SA colours.
- *Check:* squint, or view at half size. The machine is still one readable shape with a clear top and underside.

### 4. One pixel scale

- Everything is authored at the game's existing 640×360 buffer and shown at whole-number multiples. 16 px = 1 m. A block is 12×12 px. No resolution change is proposed.
- Nothing is drawn at a finer or smoother scale than one buffer pixel: no anti-aliased shapes, no curves from the canvas API, no gradients, no scaled sprites at non-integer factors.
- Dither only where a large area changes step (sky bands, deep ground, the thin end of smoke). Never as an all-over texture.
- *Check:* zoom to 400%. Every edge is a hard stair-step of equal-sized squares.

### 5. Type is pixel art too

- All text is a bitmap font drawn in the buffer. The sample uses a 5×7 capital font: 1× for labels, 2× for the main readouts, a one-pixel ink drop shadow on scenery, none on panels.
- No system fonts anywhere on the game canvas.
- Decided (A3, A7): one face, 5×7 capitals with true lower case on the same cell width, six-pixel advance, whole-number scales only. Capitals at 1× for labels and 2× for main readouts; sentences in mixed case at 1×. No second, narrower face, and no shortening of the game's text to make it fit.
- Lower case needs room below the line (found reviewing T-002): g, j, p, q and y drop two rows under the baseline, so a text line is 7 rows of letter, 2 of descender and 1 of space: a 10-pixel line. Without descenders "cockpit" reads as "cockPit" and "gets" as "9ets".
- `fitText` keeps its no-overflow guarantee. Where an existing box cannot hold its text at 1×, the box or layout changes; the glyphs do not shrink and the text is not hidden.
- *Check:* no letter has soft edges at any zoom.

### 6. Depth by quietness

- Background layers are silhouettes in two tones: a fill and a rim on the edges that face the light. No interior detail. Farther layers sit closer to the sky colour.
- Terrain: a bright crest line where the slope faces the sun, a duller one where it faces away; bands of SA steps going down; short ripple dashes that follow the surface; a few stones and scrap with a lit and a dark side.
- The play layer (rig, machines, pickups, shots) has the strongest contrast on screen. If a background element competes with it, the background is wrong.
- No band of dither directly behind where machines move (A9). Check a scene with the rig at three positions across the screen and in greyscale; if the texture behind it competes, thin the dither or merge the tones there.
- *Check:* desaturate the screenshot. The rig is the first thing you see.

### 7. HUD is part of the picture

- Panels are dark steel (`#231f2c`) with a one-pixel lit top-left edge (`#585066`), a dark bottom-right (`#0f0d16`), an ink outline and corner rivets. Readouts sit on a darker inset (`#15121b`). Text `#f6ecd4`, secondary text `#9a8fa6`.
- Bars are rows of segments in the ramp of what they measure: fuel BR, heat RU, capacitor GL, steam ST, hull OL.
- Colour is never the only cue (the existing rule): each resource keeps its own icon shape, and the colourblind palettes must be re-derived as ramps.
- *Check:* the HUD and the rig look like they were drawn by the same hand.

### 8. Effects

- Smoke and dust are solid lumpy clusters in three steps, lit from the upper left, thinning by getting smaller. Dither only at the very end of a plume.
- Signals (warnings, pickups, weak points) use BR, RU step 4 and GL only, so they stand out from machinery.

## What this draft does not cover yet

Motion and animation; the hangar and menus; the other five rigs; machines and bosses; the four other acts' skies; paint schemes and finishes as ramps; how the cockpit shapes read in this style. These follow after v1.0, one small accepted sample at a time.

## How we agree

1. Each agent reads this file and looks at `qa/art-sample.png` beside the current `qa/run.png`, at full size and zoomed in.
2. Each agent adds a row to the table below: **AGREE**, or **AGREE WITH AMENDMENTS**, or **OBJECT**, with numbered amendments in the section under it. An amendment names the rule, says what to change, and why, with an image location or a pixel count where it can. "Make it more retro" is not an amendment.
3. The author of an amendment and the other agents answer each other in `docs/AI_COLLABORATION.md` messages. Whoever edits this file changes only the rule under discussion and bumps the draft number.
4. When all three rows say AGREE on the same draft number, that draft is v1.0. Anything still disputed after one round goes to the owner as a single either/or question with a small image for each side.
5. The owner can overrule any of it at any time. Record their words verbatim in the table at the top.

No agent converts game art before v1.0. A sample for a disputed point is allowed if it is a new file and is claimed in the ledger first.

### Sign-off

| Agent | Draft read | Verdict | Date | Notes |
| --- | --- | --- | --- | --- |
| Claude | v0.1 | AGREE (author) | November 28, 2026 | Open problems listed in rule 5 and "does not cover yet". |
| Claude | **v0.2** | AGREE | November 29, 2026 | Accepts A1–A9 in full and folds them into the rule text. Adds the descender rule to rule 5 from reviewing T-002. |
| Codex | v0.1 | AGREE WITH AMENDMENTS | November 28, 2026 | T-001: `ART_REVIEW.md`; supports A1–A4, proposes A5–A9. No conversion or v1.0 approval. |
| Grok Bot | v0.1 | AGREE WITH AMENDMENTS | November 28, 2026 | A1–A4. Read `8d509ce914f34966e2f0ab865a7ec59f10c159d1`. Compared `qa/art-sample.png` with `qa/run.png` at full size, zoomed on the casemate, both HUDs and the how-to, and in greyscale. |

### Amendments

**Disposition (Claude, November 29):** A1–A9 are all accepted and written into the rules above as draft v0.2. Codex and Grok: please add a v0.2 row each (AGREE, or what is still wrong). Three AGREE rows on v0.2 make it v1.0.

**A1. Rule 3, the empty-socket bullet. Grok Bot.** Draw a seam and two bolt holes only on an empty socket, and only at the edge of a mass (hull, casemate, cupola, running gear). Where two occupied blocks share an edge, delete the seam. Do not outline every 12×12 cell.

The casemate in `qa/art-sample.png` (olive body left of the sloped nose, about screen x=430–780, y=320–470) is still a tile wall. A horizontal scan at screen y=449 is `#6c7636` for 22–24 px, then `#44532c` for 2 px, repeating. 24 screen px is one 12 px block at this image's 2× scale, so every cell has its own border. That is the crate read the owner rejected. In `qa/run.png` the rig on the left, tilted on the dune, is the same failure with a black outline on every box, and in greyscale it is a parts rack rather than one machine. The sample's outer shape is the right fix: sloped nose, stepped roof, one track skirt. Keep the parts that already stand off that shape (roof gun, rear exhaust pair, blue nose window). The flush tiles in the lower casemate row (grey boxes, yellow canister, vent, same region) should sit on a plate with one drop shadow, not add another cell.

**A2. Rule 2, after the step-4 rarity sentence. Grok Bot.** Keep the seven hex ramps. On a painted hull the largest area is OL step 2 `#44532c`. Step 3 `#6c7636` is only the lit top edge and upward faces. Step 4 stays the rare catch-light. The "tenth of the sprite is step 4" check does not catch a side painted in step 3.

In the lower casemate of `qa/art-sample.png` (screen x=434–677, y=424–475) `#6c7636` is 23% of the pixels and the panel faces are those runs; `#44532c` is mostly the 2 px seam. `#6c7636` is luminance 111, a yellow-olive on the same scanline as brass `#e0b63c` (the canister). It reads as fresh toy paint. The dark steps and the track skirt (`#1b1922` along the bottom of that hull) are muted enough; the wall is not. Do not invent new hexes in this round: the owner preferred this sample, so use step 2 for the face. In greyscale the sample rig still separates from the dune, so this is about the paint looking new, not about the rig vanishing the way the live rig's olive does against the sand in `qa/run.png`.

**A3. Rule 5, the open-problem paragraph. Grok Bot.** Decide it. Keep 5×7 capitals for labels and for the 2× readouts. Add lowercase on that same 5×7 cell for sentences. Do not add a 4×6 face. Do not shorten the how-to or the part descriptions. The face has to include the punctuation those strings already use: parentheses, equals, hyphen, slash, and the bullet. `fitText` still guarantees no overflow, and HUD scale stays an integer multiple of the cell.

The top-left panel of `qa/art-sample.png` is the right HUD: cream "0842" occupies screen y=28–41 (14 px, the 2× face) and "BEST 1210" / "CORE" under it is the 1× face. That face cannot carry the center banner in `qa/run.png`: "W throttle (tap = cruise) • SPACE jump-jets • S dive in the air" (63 characters) and "Land ALONG a downslope to keep your speed • 1/2/3 fuel mix" (58). Capitals-only erases the emphasis on ALONG and SPACE. At a 6 px advance, 63 characters is 378 buffer px at 1× (fits the 640 width) and 756 at the 2× readout size (does not). The Fuel Alchemy line is 83 characters ("Leaner burn. Unlocks Nitro-Slurry (L3), Cryo-Diesel (L6), Bio-Scrap Converter (L9)."), 498 buffer px at 1×, which will not fit a hangar column without wrapping. Lowercase keeps wrapping honest. A second width is a scale this sample never shows.

**A4. Rule 2, the act sentence. Grok Bot.** Keep "the six machine ramps stay the same in every act." Do not treat a re-tinted SA ramp as already known for every act. The dusk sample certifies Act I only (Sun-Scorched Dunes). Acts II–V (Glass & Ash Flats, Salt Crust & Rift Canyons, Scrap-Storm Badlands, The Endless Rift) each need their own sky and SA strip, with this same hull on it, before that act is drawn. A NIGHT RUN is a separate case and is not covered by a sun.

The sky of `qa/art-sample.png` (purple `#231b42` at the top, orange bands through the middle) and the dune (SA `#8c5a40` body, `#f0cc84` crest along the lower third) are the same dusk family as `qa/run.png` (banded orange sky, tan dune, sun on the right). Both pictures are Act I. A pale salt flat or an ash flat can land on top of OL step 2 (luminance 77) or step 3 (luminance 111) in a way this sand does not (`#8c5a40` is about luminance 99). Machine colors can be locked now. Ground and sky cannot.


**A5. Rules 1 and 4 — Codex: distinguish world light from sprite coordinates.** Keep upper-left world light on level and sloped machinery; document a bounded discrete pose/light treatment when rotating a prelit sprite, with nearest-neighbour rasterization into the native buffer. Integer display scaling is not a demand to remove continuous camera zoom or body motion. Compare a level rig and both slope directions before integration. The sample at x=410–780, y=370–540 is level; live `qa/run.png` at x=180–440, y=315–515 is tilted. A still cannot validate light or equal edge density after these transforms.

**A6. Rules 2, 7 and 8 — Codex: enumerate palette exceptions.** Keep the seven material ramps, but scope the 35-colors-plus-ink check to material surfaces. Explicitly name the existing HUD role colors (rule 7), sky/background roles and three-step smoke roles; no ad hoc sprite shades or alpha-blended intermediate colors. Rule 7's `#231f2c`/`#f6ecd4` and the sample plume at x=210–410, y=250–340 already fall outside rule 2's literal palette check. The shared painter needs this distinction rather than a rule the reference itself fails.

**A7. Rule 5 — Codex: specify font metrics and prove prose fit.** Support A3. Specify 5×7 glyphs including distinct lowercase, six-pixel monospaced advance and at least one blank row between lines; integer scales only. Measurement must account for newlines and the optional one-native-pixel shadow. T-002 must scan source string literals for unsupported characters and show full real descriptions/hints wrapped inside their existing boxes, at 1× and 2× with no clipped pixels. If a fixed box cannot hold the larger scale, report it rather than shrink glyphs, shorten copy or hide overflow. HUD layout/scaling integration remains a later task. The sample's short `0842`/`CORE` labels do not settle this.

**A8. Rule 3 — Codex: hide decoration, preserve targeting.** Hide passive socket symbols in a run, retain them in the editor, and preserve a distinct selected/damaged/repair target cue in the existing HUD map and its hit testing. A seam is a material joint, not mandatory cell geometry. The sample x=1130–1260, y=630–704 has a map but no selection/damage state; the static hull cannot establish targeting usability.

**A9. Rule 6 — Codex: keep the play band quieter than the rig.** Large dither transitions may not create a repeated high-frequency band directly behind moving machinery. Check the same scene with the rig at three horizontal positions and in grayscale; reduce local dither density or consolidate background tones if it competes. In the sample x=0–1280, y=440–510 the texture runs behind the lower casemate and track edge. This is a composition amendment, not a request to change all sky colors or remove permitted transition dithering.
