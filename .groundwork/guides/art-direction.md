# Art direction and asset contract

Status: schema stable; art may be refined without changing names or layout rules.
Owner: art (`public/assets/*`, `tools/art/*`). Consumer: `src/world/*`.

## Runtime contract (read this first)

Load `/assets/manifest.json`. All coordinates are pixels in the source sheet.

- `tileSize`: 16. Render at integer scale only, `imageSmoothingEnabled = false`. Snap draw positions to whole screen pixels.
- `seasons`: the build generates `["summer","transition","winter","cyclone"]`. The game uses only `summer` for `wet` and `winter` for `dry`.
- `biomes`: `["coast","farm","river","forest","hills","market","harbour"]` (district order).
- `sheets.terrain.path` and `sheets.objects.path` are templates: `/assets/sheets/terrain/{biome}-{season}.png`, `/assets/sheets/objects/{biome}-{season}.png`. Every biome/season variant has the SAME layout, so one coordinate table serves all variants. Swap the image only.
- `sheets.characters.path` = `/assets/sheets/characters.png`, `sheets.items.path` = `/assets/sheets/items.png` (season independent).
- `/heritage/island.png` is a separate atlas with 12 sprites.

### tiles (terrain sheet, always 16x16)
`tiles[name] = { frames: [[x,y],...], fps?, walkable, group, autotile?, piece? }`.
One frame = static. Animated tiles (`lagoon`, `ocean`, `reef`, shore autotiles, `tall_grass`, `sugar_cane`) cycle `frames` at `fps`. Use one global clock so shore and open water stay in phase.

### autotiles
`autotiles[set].pieces[piece] = tileName`. Sets: `sand_on_grass`, `dirt_on_grass`, `tall_on_grass`, `lagoon_in_sand`, `ocean_in_sand`, `ocean_in_rock`. Region X = the first word (e.g. lagoon), background Y = the last word.
Pieces for a cell of X: `c` (all neighbours X); `n`,`s`,`w`,`e` (Y on that side); `nw`,`ne`,`sw`,`se` (outer corner: Y on both those sides); `inw`,`ine`,`isw`,`ise` (inner corner: all 4 sides X but the diagonal neighbour is Y). Thin 1-tile strips: use `c`. Draw Y's base tile under nothing; pieces are opaque.

### cliffs
`cliff_top_{l,m,r}` (plateau edge with lip), `cliff_face_{l,m,r}`, `cliff_base_{l,m,r}` (shadow onto lower grass), `cliff_side_{w,e}`, `cliff_stairs` (walkable).

### objects (objects sheet, alpha)
`objects[name] = { frames: [[x,y],...], w, h, anchor: [ax,ay], collision: {x,y,w,h} | null, fps?, layer }`.
- `anchor` is the foot point inside the sprite. Draw at `worldFeet - anchor`. Y-sort by world feet y.
- `collision` is a pixel rect relative to sprite top-left; it is always a whole number of 16 px tiles aligned to the anchor tile grid (blocked cells = rect / 16).
- `layer`: `"ysort"` (trees, houses, props, vehicles) or `"ground"` (decals: shadow, flowers drawn under sprites).
- Animated objects: palms sway (`fps`), bus/bike have directional variants named `bus_{down,up,left,right}`.

### characters (characters sheet)
`characters = { frameW: 16, frameH: 24, anchor: [8,22], directions: ["down","up","left","right"], framesPerDirection: 3, walkCycle: [1,0,2,0], walkFps: 8, rows: { player: 0 }, npcs: [ { index, row, role } ] }`.
Frame position: `x = (dirIndex*3 + frame) * 16`, `y = row * 24`. Frame 0 = stand, 1/2 = steps. Idle = frame 0.
Row 0 holds the player. The 112 NPC rows use a global zero-based index: `npcs[i].index = i` and `row = i + 1`. Each district has 16 NPCs. District `d` (0–6) uses indices `16*d` through `16*d + 15`.
Critters (`dodo`, `tortoise`, `crab`, `fody`) are in `objects` with 2 frames.
Bicycle: draw `bike_{dir}` (32x32, anchor [16,28]) at the player feet, then the normal `player` frame 3 px higher (pedal = walk frames). Bus: `bus_{down,up}` 32x64, `bus_{left,right}` 64x32.

### Object names (60)
Trees/plants: `palm`, `palm_lean`, `palm_lean_left` (2-frame sway), `flamboyant` 48x48, `mango_tree`, `forest_tree`, `litchi_tree`, `filao` 32x48, `banana`, `banana_b`, `mangrove`, `bush`, `bush_hibiscus`, `bush_bougainvillea`, `bush_tea`.
Rocks: `rock`, `red_rock`, `boulder`, `sea_rock` (4-frame foam; place on water).
Buildings 64x64 unless noted: `house_red`, `house_teal`, `house_pink`, `house_blue` (creole veranda), `boutik`, `tin_hut` 48x48, `chapel` 64x80, `shop_town`, `shop_city`, `town_pharmacy`, `town_cafe`, `town_bus_office`, `town_fishmonger`, `town_house_violet` (gabled town style). Collision blocks the bottom tile rows of the footprint; the door interaction tile is the tile directly below the anchor (outside the sprite).
Props: `bus_stop`, `stall_fruit`, `stall_fish`, `sign`, `fence_h`, `fence_v`, `crate`, `barrel`, `bench`, `lamp`, `well`, `flower_pot`, `pirogue_red`, `pirogue_blue`, `shadow` (ground layer, draw under every character).

### Items (24)
`coconut pineapple litchi mango banana_bunch fish shell pearl dholl_puri tea_leaf vanilla sugar_cane herbal_tea rupee_coin key map_scroll letter bus_ticket bicycle_bell radio_recorder chest chest_open alouda gateau_piment`.

### items (items sheet, 16x16, alpha)
`items[name] = { x, y, w: 16, h: 16 }`. HUD icons live separately in `public/hud` (not owned here).

## Visual direction
Sourced findings from the four supplied references (studied visually; no assets copied):
- Ref 0 (GB->DS collage): 16 px tiles, ~22 px people, round clustered tree canopies, clear paths, ledges/cliffs as horizontal bands, foam-edged coast.
- Ref 1 (bright village): saturated yellow-green grass kept mostly FLAT with sparse 3 px blade marks; warm yellow paths with jagged grass-tuft edges and a dark grass rim; flower beds, wooden fences, chunky dark outlines. Applied: `grass`, `dirt` (warm yellow path; red earth in `hills`), `*_on_grass` tufted edges.
- Ref 2 (lake camp): natural shore = grass/sand lip, wet-sand band, solid white foam line, flat blue water with sparse moving ripple dashes; rocks with foam rings; clustered conifers and flower clumps. Applied: `water()` flat + ripples, `*_in_sand` foam rim, `sea_rock`, `filao`.
- Ref 3 (town): grey rounded cobbles with dark mortar, gabled roofs split light/dark with plank stripes and white fascia, icon sign boards, cream brick walls, framed blue windows, wooden doors. Applied: `cobble`, `town_*` buildings.
Rules: 4-step ramps, top-left light, outline = neighbour colour darkened 70% (never flat black), no per-pixel noise on large areas, texture only as deliberate clusters.
Mauritian identity (original): creole houses with red corrugated tôle roofs and white lambrequin lace eaves, verandas with shutters; flamboyant (red flowering) trees, coconut palms, banana, filao (casuarina), sugar cane, upland tea rows, basalt dry-stone walls and black basalt shore rocks, turquoise lagoon with coral, Le Morne-like cliffs, pirogue boats, island buses, bicycles, dodo/tortoise/fody critters.
- Wet summer has lush vegetation. Dry winter has cooler colours and yellower grass.
- Generated concept art: `public/assets/art/key-art.png`, `public/assets/art/title-bg.png` (image model; title/loading only, not tiles).

## Regenerate
Run `node tools/art/build.mjs` to regenerate the sheets and `manifest.json`. Then run `node tools/art/check.mjs`. Biome tints and seasons: `tools/art/palettes.mjs`.

Use `.groundwork/scripts/scenery.mjs` to capture the running game. Copy the wet coast capture to `tools/art/preview/coast-summer.png` and the dry coast capture to `tools/art/preview/coast-winter.png`. The sheet build leaves these captures untouched.

## Known gaps
Bike front/back views and bus front/back are simple. Sea-rock foam is subtle. Seasonal look is palette-driven (same shapes).
