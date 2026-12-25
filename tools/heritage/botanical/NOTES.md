# Botanical focal props

- `source.png`: one generate_image request (default model), using `public/assets/art/key-art.png` as the style reference. The backdrop is transparent. Its hidden RGB values are not clean, so always use the alpha channel.
- Build: `uv run --with pillow --with numpy python tools/heritage/botanical/build.py`, which writes `public/heritage/botanical.png` and `preview.png` (4x scale, on the lawn checker from the approved heritage sheet).
- Atlas: 288x288, 96x96 cells, sprites bottom-centred with a 2px bottom margin, binary alpha.

Cells 3-6 are hand-drawn in `structures.py`, straight-on like the approved `tools/heritage/build.mjs` sheet (same ramps, basalt foundation, lambrequins, outline). Their `SIZES` entries are unused. The source art is used only for the foliage cells.

The build redraws each foliage sprite instead of averaging it:

1. Trim the pale edge fringe and drop debris from adjacent cells.
2. Label each source pixel by material. Each output pixel takes the winning material, so colours do not mix.
3. Paint each material from a fixed ramp in `RAMPS`. Canopies get one broad light from the upper left with teal shadow. Roofs get flat planes with ribs.
4. Merge single-pixel noise, then add a 1px dark outline in the colour of the material.

| Cell | Prop | Size |
|---|---|---|
| 0 | flamboyant tree | 58x47 |
| 1 | coconut palm | 42x56 |
| 2 | banyan | 57x54 |
| 3 | Creole house, coral hipped roof, twin vents (hand-drawn) | 68x60 |
| 4 | Creole house, blue roof, centred gable with round vent (hand-drawn) | 68x59 |
| 5 | chapel (hand-drawn) | 46x60 |
| 6 | flower bed, basalt border (hand-drawn) | 42x24 |
| 7 | hibiscus + banana | 37x36 |
| 8 | basalt rocks + palms | 49x46 |

Sizes include the outline. Earlier sizes for cells 0, 1, 3, 4 and 6 also counted stray pixels at the cell edges.

Integration: frame `i` is at `x = (i % 3) * 96`, `y = floor(i / 3) * 96`. Anchor each sprite at its bottom centre, `(48, 94)` in the cell, at the tile foot. Draw sprites in y-sorted order. Use nearest-neighbour scaling.
