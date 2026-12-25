# Creoland promo — storyboard and file contract

Twitter/X promo. Cute, exciting, ~30 s. Most viewers autoplay **muted** on a phone, so on-screen text must carry the message without sound; sound rewards those who unmute.

## Output

- 1920×1080, 16:9, 30 fps constant, exactly 30.0 s (900 frames).
- Final: `promo/out/creoland-promo.mp4` — H.264 High, yuv420p, `+faststart`, AAC-LC 48 kHz stereo 192 kbps. Integrated loudness about −14 LUFS, true peak ≤ −1 dBTP. Target size under 60 MB.

## Musical grid (shared by audio and picture)

- 120 BPM, 4/4 with a séga triplet (12/8) shuffle feel. Beat = 0.5 s (15 frames). Bar = 2.0 s (60 frames). 15 bars.
- Bar *n* starts at `(n − 1) × 2.0 s`. Cuts land on beats; big moments land on downbeats.

| Bars | Time (s) | Section | Music energy |
|---|---|---|---|
| 1–2 | 0.0–4.0 | Hook | Intro: triyang + maravann, light plucks, melody hint, riser into 4.0 |
| 3–4 | 4.0–8.0 | Explore | **Drop** at 4.0: full séga groove, bass, lead melody |
| 5–6 | 8.0–12.0 | Chat | Groove continues, melody answer phrase |
| 7–8 | 12.0–16.0 | Learn | Groove, slight lift, fill + riser into 16.0 |
| 9–10 | 16.0–20.0 | Play | **Chorus** (highest energy), bell counter-melody |
| 11–12 | 20.0–24.0 | Travel | Chorus continues, fast cuts on every beat |
| 13 | 24.0–26.0 | Map | Breakdown: drums drop, rising arpeggio, riser into 26.0 |
| 14–15 | 26.0–30.0 | End card | **Final hit** at 26.0, short tag, button by ~29.0, tail fades to silence at 30.0 |

## Scenes

Captions: short (≤ 6 words), big, top-centre, game pixel font (Jersey 10). Keep important content ≥ 80 px from edges and clear of the bottom-left/bottom-right corners (X player controls).

1. **Hook 0.0–4.0** — `public/assets/art/key-art.png`, slow push-in. 0.25 s: Lina's sprite pops up with squash/stretch. 0.5 s: speech bubble **"Bonzour!"** with small gloss "hello" (SFX pop + Kreol voice "bonzour"). 2.0 s: headline **"Learn Mauritian Creole"** pops on the beats: "Learn" at 2.0, "Mauritian Creole" at 2.5. 3.0 s: small "Morisyen". 3.5–4.0: whoosh transition landing on 4.0.
2. **Explore 4.0–8.0** — clip `walk`: player walks through Coconut Cove toward Lina (gold "!" marker). Caption **"Explore a tropical pixel island"** (HUD island icon) at the bottom, so Lina stays in view.
3. **Chat 8.0–12.0** — clip `dialog`: Lina's dialogue opens, tap **"Bonzour!"**, **"Correct!"**. No XP: the game gives XP only for a complete quest. Caption **"Chat with locals in Kreol"**. Tap ripple at click position.
4. **Learn 12.0–16.0** — clip `words`: Words on, tap a highlighted word, English tooltip + voice "kaye-la". Then type **"Mersi"** (key SFX) → Correct. Captions **"Tap a word to hear it"** → at 14.0 **"Type your answers"**.
5. **Play 16.0–20.0** — four 1.0 s cuts at 16.0 / 17.0 / 18.0 / 19.0: `sega`, `market`, `kitchen`, `festival`, each with a label chip. Caption **"Play island mini-games"**. Séga pad taps sit on the beat.
6. **Travel 20.0–24.0** — seven 0.5 s cuts at 20.0 … 23.0 (`district-cove`, `-cane`, `-creek`, `-ridge`, `-heights`, `-junction`, `-harbour`), district name chip slams in each cut, counter 1/7 … 7/7; 23.5–24.0 whoosh into the map. Caption **"7 districts to discover"**.
7. **Map 24.0–26.0** — island map (`map`): pins 1–7 pop on eighth notes from 24.25 with rising notes. Caption **"Unlock new places as you learn"**.
8. **End card 26.0–30.0** — 26.0 **CREOLAND** logo slam (HUD emblem + wordmark), confetti in Mauritius flag colours (red #EA2839, blue #1A206D, yellow #FFD500, green #00A551). 26.5 player + Lina sprites bounce. 27.0 tagline **"Learn Mauritian Creole on a pixel island"** and **"Play free in your browser · No account needed"**. 28.0 bubble **"Bonzour zot tou!"** (Hello, everyone!) + voice. Hold to 30.0.

## Look

Match the game UI (`src/ui/game.css`): ink `#1b2340`, paper `#fff6dc`, teal `#0f5a5e`, coral `#f0644f`, gold `#f2b233`; cream paper panels with ink outline and chunky offset shadow. Fonts: Jersey 10 (display), Atkinson Hyperlegible Next (small text). Pixel sprites/icons scale with nearest-neighbour only. Motion: bouncy (squash/stretch, overshoot), snappy entrances, nothing floaty.

## File contract (all paths under `promo/`)

| Owner | Path | Content |
|---|---|---|
| Capture | `capture/` | Capture scripts |
| Capture | `assets/clips/<name>.mp4` | 1920×1080, 30 fps CFR, no audio. Names: `walk`, `dialog`, `words`, `sega`, `market`, `kitchen`, `festival`, `district-{cove,cane,creek,ridge,heights,junction,harbour}`, `map` |
| Capture | `assets/clips/map.png` | Full-resolution still of the island map |
| Capture | `assets/clips/events.json` | Per clip: duration, fps, timestamped events (`tap`, `key`, `dialog-open`, `correct`, `tooltip`, `pad`, …) with x/y in 1920×1080 space and a label |
| Capture | `assets/clips/contact-sheet.png` | First/middle/last frames of every clip |
| Audio | `audio/` | Music and SFX generators |
| Audio | `assets/audio/music.wav` | 48 kHz stereo, exactly 30.000 s |
| Audio | `assets/audio/stems/*.wav` | drums, bass, chords, lead (same length) |
| Audio | `assets/audio/music.json` | Grid, section markers, hit times |
| Audio | `assets/audio/sfx/*.wav` | Tonette sounds + transitions (whoosh, riser) |
| Audio | `assets/audio/voice/*.wav` | `bonzour`, `kaye-la`, `mersi`, `bonzour-zot-tou` |
| Composition | `index.html`, `compositions/`, … | HyperFrames project |
| Composition | `out/` | Renders (ignored by Git) |
