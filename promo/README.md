# Creoland promo

A 30-second promo for X (Twitter), 1920×1080 at 30 fps. It is a [HyperFrames](https://hyperframes.heygen.com) project: HTML and GSAP, rendered to MP4. The plan and the file contract are in `STORYBOARD.md`.

## Commands

Run these from `promo/`. You need Node 22 or later and FFmpeg.

| Command | Result |
|---|---|
| `npm install` | Installs HyperFrames and GSAP |
| `npm run preview` | Opens the film in the HyperFrames studio |
| `npm run check` | Checks lint, layout, motion, contrast and audio |
| `npm run render:preview` | Renders `out/preview.mp4` |
| `npm run render` | Renders the film to post, `out/creoland-promo.mp4` (see "The final file") |
| `npm run stills` | Saves review frames from `out/preview.mp4` to `out/stills/` |
| `npm run stills -- out/creoland-promo.mp4` | Saves review frames from the final film |
| `npm run media` | Updates `index.html` from the clips and cues (preview, check and render do this first) |
| `npm run images` | Rebuilds the derived pixel art in `assets/images/` after the game art changes |

## Change the clips

`clips.json` controls all gameplay footage.

- `dir` is the clip folder. Change this one line to use a different folder. The folder must contain the `.mp4` files and `events.json`.
- `start` and `duration` are the shot's place in the film, in seconds.
- `sync` puts an event on a film time. For example, `{"event": "correct", "at": 9.5}` trims the clip so that the first `correct` event in `events.json` occurs at 9.5 s. Add `nth` to use a later event. When you record a clip again, the shot aligns itself.
- `in` is a fixed trim, for shots without a `sync`.
- `camera` is the framing. The clip point `x`, `y` goes to the centre of the frame, and `zoom` makes it larger. Later entries are moves that start at `at` and take `over` seconds. A move slows down at its end. Add `"ease": "none"` for a slow push at a constant speed.

Every `tap` and `pad` event in a shot gets a tap burst at its position. Taps in the first 0.4 s of a shot do not, because a transition covers them.

If a clip is missing, `npm run media` stops and names the file.

After you record a clip again, check the framing. These positions depend on it:

- The iris at 8.0 closes on Lina and opens from her portrait: `--x` and `--y` of `#tr-close` and `#tr-open` in `compositions/transitions.html`.
- The "Correct!" stickers sit beside the reply: `left` and `top` of `.reply` in `compositions/chat.html` and `compositions/learn.html`. In Chat, the `x` and `y` move of `#chat-reply` follows the camera's push.
- The dialog shots show the whole panel, with a gap for the caption above it.
- The world shots start below the game's HUD: `y` is 528 or more in `walk`, and 636 or more in the `district-*` shots.

## Change the sound

`cues.json` contains every sound. The music bed is the first line.

```json
{"t": 9.5, "file": "sfx/success.wav", "gain": 0.8, "on": "Correct!"}
```

- `t` is the film time in seconds, `file` is a path in `assets/audio/`, and `gain` is the volume. 1 is the level of the file, and the maximum is 3.98. `on` is a note for people.
- `duck` on the music bed is the share of its volume that stays under each cue from `voice/`. The dips move with the voice cues.
- `npm run media` prints the film time of every tap, key and answer. Use these times for the cues.
- If a sound file is missing, the script prints a warning and skips that cue. The film still renders.

## The final file

`npm run render` has two steps:

1. HyperFrames renders `out/master.mp4` with a limit on the video bitrate (`--max-bitrate` and `--buffer-size` in `package.json`).
2. `scripts/finish.mjs` copies the picture, sets the sound to −14 LUFS with a true peak of −1.2 dBTP or less, and writes `out/creoland-promo.mp4`. It stops if any one-second window is above 20 Mbps, because the web upload limit of X is 25 Mbps. Then it prints the measurements and deletes the master.

The film is 1920×1080, 30 fps, 30.0 s, H.264 High, yuv420p, BT.709, with AAC-LC stereo sound at 48 kHz and 192 kbps.

## Scene map

The music is 120 BPM: a beat is 0.5 s and a bar is 2 s. Each scene file uses local time, and a comment at its top gives the film time of its zero.

| Scene | File | Film time | Clips |
|---|---|---|---|
| Hook | `compositions/hook.html` | 0–4 | Key art |
| Explore | `compositions/explore.html` | 4–8 | `walk` |
| Chat | `compositions/chat.html` | 8–12 | `dialog` |
| Learn | `compositions/learn.html` | 12–16 | `words`, in three parts |
| Play | `compositions/play.html` | 16–20 | `sega`, `market`, `kitchen`, `festival` |
| Travel | `compositions/travel.html` | 20–23.5 | Seven `district-*` clips |
| Map | `compositions/map.html` | 23.5–26 | `island-wide.png` |
| End card | `compositions/end.html` | 26–30 | None |

`compositions/transitions.html` contains the transitions. It uses film time.

| Time | Transition |
|---|---|
| 4.0 | The camera flies through the key art into a flash |
| 8.0 | An iris closes on Lina and opens from her portrait |
| 12.0 | Pixel dissolve |
| 16.0 | Leaves rush across |
| 20.0 | The stripes of the Mauritius flag sweep across, and the first district name lands on them |
| 23.5 | Harbour City shrinks like a postcard into the map (in `index.html`) |
| 26.0 | Colour rings burst into the end card |

## Other files

- `index.html`: the film timeline, the shots and their cuts. Do not edit the part between the `media` markers, because `npm run media` writes it.
- `compositions/components/kit.css`: the look (colours, panels, captions, bubble, stickers).
- `compositions/components/kit.js`: the motion (pop, slam, hop, burst) and the map marker positions.
- `scripts/`: the scripts behind the commands above.
- `out/`: renders and stills. Git ignores this folder.
