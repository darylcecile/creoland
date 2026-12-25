# HUD art and composition

## Assets

- Source: `tools/hud/build.mjs` (hand-authored 16x16 grids, no dependencies). Rebuild: `node tools/hud/build.mjs [preview.png]`.
- Output: `public/hud/{map,journal,bag,pin,coin,star,sun,rain,talk,bike,sound,leaf,emblem}.png`, all 16x16 RGBA, fully opaque pixels.
- Render at integer scale only: 32 CSS px (2x) default, 48 px (3x) for emphasis. Use `image-rendering: pixelated`. Do not render at 28/36 px; it blurs pixels.
- Palette: navy outline `#1b2340`, teal shadow `#0f5a5e`, gold `#f2b233`, coral `#f0644f`, ivory `#fff6dc`, turquoise `#3cc9c0`. Use the same tokens in HUD chrome.

## Composition

- The world is full-bleed from frame one. No start screen, hero, or large panel. The player stands on screen and can move at once.
- First action: one small ivory `talk` bubble above the nearest NPC, and a one-line hint chip ("Tap to walk" on touch, "WASD / arrows" on desktop) that fades after the first move.
- Corners only. Top-left: compact stat strip (coin + count, star + XP, sun/rain). Top-right: `map`, `journal`, `bag` in a 3-button cluster. Keep the centre 60% of the screen clear.
- Respect `env(safe-area-inset-*)`. Total HUD height at the top is at most 48 px.

## Chrome

- Buttons: 44x44 px hit area, 40x40 visible tile with a 2 px navy border, ivory fill, a 2 px inner highlight top-left (`#ffffff` at 60%) and a 2 px gold-shade `#c77a1f` inner shadow bottom-right. No border radius beyond a 2 px stepped corner (clip-path).
- Pressed: shift icon 2 px down, remove the bottom bevel. Focus: 2 px turquoise ring outside the navy border.
- Dialog: bottom sheet at most 30% of the height, ivory with navy 2 px frame, portrait left, `talk` advance arrow right. Panels for map/journal/bag open as a framed overlay over the dimmed world; they never load on startup.

## Typography

- Use locally bundled Atkinson Hyperlegible Next at 17–18 px for learner text. Set answer choices such as “Orevwar!” and “Bonzour!” at 19 px semibold (600).
- Keep Jersey 10 for pixel-style headers and the HUD.
- Kreol text must support accents; verify glyph coverage for é, è, ç before use.
- Numbers on the stat strip use a 1 px navy text shadow on all four sides for legibility over the world.

## Controls

- Phone: tap-to-walk on the world plus an optional left-thumb virtual pad that appears only where the thumb touches. A single right-thumb action button (`talk` icon) appears only when an interaction is in range.
- Desktop: WASD/arrows to move, E/Space to interact, M map, J journal, B bag, Esc close. Show key letters as small badges on the HUD buttons only on hover or focus.
- `sound` toggles audio; `bike` appears only after the bike is unlocked. `leaf` marks new vocabulary in the journal; `pin` marks quest targets on the map.
- Honor `prefers-reduced-motion`: no bobbing icons or screen shake.
