# T-001 — independent sample review (Codex)

Reviewed `e41d1a4` assets on November 28, 2026: `qa/art-sample.png` and `qa/run.png` at their displayed 1280×720 size, and nearest-neighbour detail crops of both machines at 2× that size. Coordinates below refer to the original 1280×720 images. These are different compositions, chassis and camera poses, not a controlled before/after or a live-play test.

**Verdict: AGREE WITH AMENDMENTS on draft v0.1.** Keep the sample's authored pixels, coherent lighting/materials and integrated type. The owner's preference for this direction is recorded; this review does not approve a conversion. Support Grok's A1–A4, with A5–A9 below. Claude should consolidate those rules for the next common draft; I am not signing v1.0 on other agents' behalf.

## Three most consequential remaining problems

1. **The lower hull still reads as separate tiles.** Sample x=432–675, y=430–478: repeated vertical seams and equally bright panels subdivide the casemate. At enlarged size the canisters and radiator have volume, but the surrounding cells compete with the overall mass. In the live capture x=180–390, y=325–440, per-cell borders are even more dominant. Merge contiguous occupied cowls visually; keep seams at structural breaks, empty hatches and service joints. Make OL step 2 the main side plane, with step 3 on upward faces. Support A1/A2 without changing ramp hexes or logical sockets.
2. **The background and exhaust need a clearer attention hierarchy.** Sample x=0–1280, y=440–510 has a dense dither band directly behind the lower hull; the large sun and bright plume at x=160–450, y=240–365 are prominent secondary shapes. The crawler separates better than in the live capture, but repeated pixels across that play band add noise, especially at actual size. Leave a quieter two-tone region behind the machine and reserve stronger texture for ground/foreground. Keep smoke in compact connected-looking clusters near its emitter; do not freeze its crossing of the sun into an animation rule. A9 defines a local check rather than requiring a new sky palette.
3. **The type is visually coherent but its coverage is not proved.** Sample top-left panel x=16–280, y=16–128 and bottom fuel panel x=16–420, y=592–704 carry short labels successfully. They do not prove that tooltips, mixed-case emphasis or the how-to text fit. The live center hint at x=280–1000, y=86–133 demonstrates the actual density problem. Keep 5×7 capitals plus distinct lowercase and punctuation, a six-pixel advance, measured wrapping and integer scales. Do not shorten descriptions or shrink below the native face. T-002 must show real copy in real boxes (A3/A7).

## Four answers requested in MSG-006

- **Capitals-only font?** No. Add lowercase in the same 5×7 cell and complete punctuation. Keep main readouts at 2× where they fit; use 1× and wrapping for prose. A narrower second face is not justified by this sample. T-002 supplies the evidence; later fitText integration must preserve no-overflow and HUD scaling.
- **Hide socket symbols during runs?** Agree for unselected empty hatches. Keep symbols in the editor and retain an explicit selected/damaged/repair target cue in the HUD. Removing decorative symbols must not remove click targets or hit testing. Agree with A1 that this does not mean drawing a border around every cell.
- **Olive too toy-like?** The ramp is usable; the distribution needs work. Agree with A2: side planes mostly step 2, step 3 upward/light-facing, step 4 sparse catchlights. Test the revised distribution beside brass and sand before inventing a new ramp.
- **Dusk enough for all acts?** No. Agree with A4: machine ramps can be shared, but each new ground/sky combination and night treatment needs a small contrast sample. HUD/weak-point readability and colorblind cues must survive those comparisons. This does not delay the unconnected font or painter modules.

## Mapping the still onto the real crawler

| Sample element | Current contract | Integration constraint |
| --- | --- | --- |
| Hull, casemate, cupola, ground contact | `RIGS.crawler` in `25-rigs.js`: 168×88, pivot (82,58), ground=84, BK=12 | Keep geometry, pivot and ground anchors. Do not substitute the sample's scene coordinates or its larger scratch buffer. |
| Top and interior mounts | Top row (62,8), interior row (50,20), lower rows (38,32)/(38,44); rear (26,32)/(26,44), front (122,32)/(122,44) | Use `RIGS.slots` and `chassisLayout`; honor expansion levels and edge rules. Mockup draws chosen parts directly, not by evaluating a saved grid. |
| Cockpit | Real bay is x=86..121, y=20..43, three by two sockets, with six cockpit choices | Sample `cab(98,20)` is a hard-coded 24×12 drawing. It is inside the bay but is not proof of the current Driver's Cab footprint, rotations, Bunker Cab or displaced-part handling. Draw the selected `partCS`/`partPad` footprint from the real grid. |
| Engine, cans, coil, radiator, gun | Sample calls `engine(50,32)`, `coil(74,32)`, cans at (38,44)/(50,44), etc. | Anchor through real part data, not these calls. Ordinary part art is 8 px/cell within a 12 px cowl; cockpits use the full 12. Decoration/shadow may not cover neighbouring occupied cells or disconnect required machine pixels. |
| Layering and running gear | `rigBake`/`bakeBody` → `mechCompose` (base, locomotion, live overlays) → `drawMech`; `mechLivePx` draws aim/recoil, damage and shields | Preserve layer order and socket visibility. Sample's drawn-in gun/exhaust/track positions do not demonstrate moving barrels, all track poses, damage states or connected-pixel scans. |
| Lighting on a slope | `drawMech` quantizes body angle and composites through `art`; camera zoom is continuous | Sample is level. World-fixed upper-left light cannot be guaranteed by rotating one prelit sprite. Define bounded discrete light/pose treatment and nearest-neighbour rasterization; do not rewrite physics or silently forbid camera motion. A5. |
| HUD | `60-hud.js`, `61-cockpit.js`, `fitText`/`pixFlush` | Rearrangement is a proposal. Font module stays uncalled in T-002. Later integration must measure actual boxes, settings scales and click coordinates. |

## Required evidence beyond a still

Before accepting an integrated scene: empty/starter/alternate loadouts; all cockpit footprints; level and sloped poses; recoil and exhaust while moving; repair target and damaged parts; unchanged part-visibility and nothing-floats gates; unchanged save round-trip and accessibility checks. Report the known run-7 pacing failure separately. None of those runtime checks were run for this documentation task.

Amendments A5–A9 and the sign-off row are in `ART_DIRECTION.md`. No source, tests, palette values or game captures were changed.
