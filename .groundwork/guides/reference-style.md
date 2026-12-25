# Reference style guide (top-down Mauritian island RPG)

Scope: style learning only. Do not copy sprites, tiles, logos, UI text, characters, creatures, or scene layouts from the references. All art is original. Measurements are estimates from the supplied screenshots (sizes from `sips`; pitch and colours by visual inspection).

## References

| ID | File (rex-clipboard-…) | Size | Art pixel pitch | Tile | Character |
|---|---|---|---|---|---|
| O (original) | B885D517 | 960×537, 5-gen strip | 2–3 screen px per art px (varies by strip) | 16 art px | ~16×24–32 art px |
| A (village) | 2D448406 | 678×452 | ~3.5–4 screen px | 16 art px (~60 screen) | ~16×22 art px, big head |
| B (lake camp) | CB295951 | 800×800 | ~2.5–3 screen px, **not grid-locked** (AI-like, soft) | 16 art px (~45 screen) | ~14×20 art px |
| C (plaza MMO) | BF2A08BE | 800×800 | ~2 screen px, crisp | 16–20 art px (~40 screen) | ~16×26 art px, chibi |

## Shared traits (adopt)

- Camera: match the exact top-down perspective and feel of the user-approved [heritage preview](../../tools/heritage/heritage-preview.png). Draw façades straight toward the viewer. Keep eaves, building bases and the flowerbed’s front edge horizontal. Show depth through visible rooftops and planting surfaces. Omit oblique three-quarter side walls and isometric angles.
- Shadows: use a soft dark ellipse under feet (C) or a 1 px darker floor patch (A).
- Grid: 16 px art tile. Character height is 1.4–1.8 tiles. Head is 40–50% of body height.
- Outlines: dark coloured outline, not pure black (for example dark green on foliage, dark brown on wood). 1 art px. Characters have stronger outlines than terrain.
- Shading: 3–4 ramp steps per material. Light from top-left. Highlight on the top-left lip, shadow band on south edge.
- Terrain edge: grass overhangs path with a 1–2 px darker lip and scattered tufts. Raised ledges show a 3–6 px cliff face (O right strips, A hedge).

## Observed colours (measured)

Method: `uv run --with pillow`, 16–24 px patches, 4-colour quantize, dominant clusters with share %. Small sample only; JPEG-like noise in B makes its values approximate. A has no water.

| Material | A village | B lake | C plaza | O original (modern strips) |
|---|---|---|---|---|
| Field grass | `#b1f94b` 58%, `#abfb4d`, `#96ec49`; accents `#8ac242` | `#85ae46` 46%, `#8cb24c`, `#879843` | `#71cd5d` 100% (flat) | `#80ce4c`, `#90e450`, shade `#609a3d`, `#436133` |
| Path / sand | `#fbe47a` ~72%, `#f9dd75`, `#fbd570` | `#dcb46b`, `#ddb66c`, `#cda55d` | dirt `#deaf94` flat; cobble `#c8d4dd` `#abbdc6` `#dee6eb` `#7f97a7` | `#dac880`, `#dfd19b`, `#e4d8a1`, shade `#ac9b70` |
| Water | n/a | open water mean `#2490d3` / `#208bcf` / `#238fd2` (box-averaged over 3 open-water areas). Earlier `#2f5c8a` `#507292` `#1b2a3a` came from a patch over a creature/rock (mean `#476581`) — not water | n/a | `#1a6dcc`, `#1667c4`, `#1162bc` |
| Foliage (trees) | `#26a027`, `#29a629`, light `#40cf43`, dark `#1c9035` | pine `#0a5026`, `#217033`, light `#459846`, dark `#022f18` | `#2ca370`, `#21885c` (blue-green) | `#4e9234`, `#306b14`, light `#8dce6a`, highlight `#b5f98d` |
| Darkest / outlines | `#5f3b45` (plum-brown), char outline `#6b2951` | `#072316`, `#2d3928` | `#07150f`, `#2a3530` | `#1a2424`, `#295a2a`, `#65453a` |

Observations:
- A is very high value and saturation (grass V≈97%, path almost pastel yellow). Grass texture uses close shades (≤ ~10% value step). Outlines are hue-shifted plum, not black.
- B is muted and darker (grass V≈68%, S≈60%). Water is a bright, saturated sky-blue (`#2490d3`), brighter and greener than O (`#1a6dcc`); grey-blue `#476581`-type tones belong to rocks/creatures in water. Pines nearly black-green.
- C is flat single-colour fills. Foliage leans blue-green. Outlines near-black green.
- O greens sit between A and B. Water is a saturated pure blue (`#1a6dcc`). Sand is pale and slightly grey.

## Differences (do not average blindly)

- Brightness/saturation order (measured grass): A > C > O > B.
- Texture: A uses dense dithered grass clumps and many leaf clusters. B uses heavy noise (over-detailed, weak pixel grid). C uses almost flat fills with sparse tuft sprites. O uses regular tile repetition with ordered texture.
- Pitch consistency: A, C, O are grid-locked. B mixes pixel sizes. **Never copy B's mixed pitch.**

## Combined target ("best of each") — recommendations, not observations

Ramps below are derived from the measured values: A-level brightness for grass and path, O/B blues for water, B-depth for canopy shadow.

1. Pixel pitch: one integer scale for all layers. Use 16 px tiles, render at 3× (48 screen px) or 4×. Nearest-neighbour only. Snap camera and sprites to whole art pixels. Source: A/C/O discipline.
2. Palette: A's warmth and saturation for land, O/B's richer blues for lagoon. Suggested island ramps (original):
   - Grass: `#436133` `#609a3d` `#8ac242` `#a8f04b` (base between O `#90e450` and A `#b1f94b`)
   - Path/sand: `#ac9b70` `#dcb46b` `#f2d878` `#fbe47a` (A top, B/O shades)
   - Foliage: `#022f18` `#1c9035` `#29a629` `#40cf43`
   - Lagoon: `#1162bc` (deep, O) `#1a6dcc` (O base) `#2490d3` (open water base, B) `#3fa8e0` `#7fe0e8` (shallow turquoise, recommendation; foam `#e8f8ff`). Do not use navy/grey-blue for open water; keep `#476581`-like grey-blue for wet rocks only.
   - Basalt rock (Mauritian volcanic): `#3a3a44` `#5c5c68` `#8a8a96`
   - Outlines per material: grass `#24502a`, wood `#4a2c18`, rock `#24242c`, skin `#6a3a28`.
   - Keep total on-screen palette at ~32–48 colours. Do not use pure black or pure white except UI text.
3. Value: mean scene brightness close to A/C (light, daytime). Keep land mid-tones bright, but give water and tree canopy one dark step so characters read. Characters must contrast with path and grass by at least 2 ramp steps.
4. Texture density: between A and C. Base tiles flat with 2–4 accent pixels. Put detail in prop sprites (flower clusters, tufts, shells, sugarcane) not in base tiles. No noise.
5. Water: B/O pattern. Flat blue with short 2–4 px light wave dashes, plus 1–2 px foam ring at shorelines and around rocks. Animate at 2–4 frames.
6. Proportions: characters 16×24 art px (C-like chibi, A head size). Trees 2×2 to 2×3 tiles round canopy (A) for tropical trees; use original palm and flamboyant (red canopy) shapes, not pines.
7. Buildings: C's clean front-facing houses (roof 40%, wall 60%, door centred, 1 px window frames). Use original Creole-style tin roofs and verandas.
8. UI: framed panel with 2 px dark border and light fill (B menu concept), crisp pixel font at integer scale. No copied menu text or icons.

## Priorities

Renderer:
1. Integer scale + nearest-neighbour + pixel snap for camera, sprites, and HUD.
2. Y-sort sprites by foot position. Draw foot shadows (ellipse, ~25% black).
3. Water tile animation and shoreline foam layer.
4. No filtering, bloom, or blur that softens pixel edges.

Art:
1. Build the ramps above as one shared palette file. Use only ramp colours.
2. Make 16 px base tiles flat; move detail to props.
3. Coloured 1 px outlines, top-left light, 3–4 shade steps.
4. Verify readability: characters stand out on grass, sand, and path in a screenshot at 1× and 3×.
