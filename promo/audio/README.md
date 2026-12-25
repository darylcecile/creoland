# Creoland promo audio

Music, sound effects and voice for the 30-second promo (`promo/STORYBOARD.md`). Everything is rendered from code.

## Regenerate everything

```sh
cd promo/audio && npm ci && npm run build
```

This takes about 15 s. It needs Node 24, ffmpeg 8 on `PATH` and Playwright's Chromium headless shell revision 1248. That is the revision for the pinned `playwright-core@1.64.1`; if it is missing, run `npx playwright-core install chromium-headless-shell`. The build:

1. Renders the four music stems, the riser and the Tonette SFX in headless Chromium with `OfflineAudioContext` (no server or port: Playwright serves the modules through `page.route`).
2. Sums the stems to the pre-master mix and masters it with ffmpeg.
3. Converts the game's voice clips.
4. Writes `music.json` and the QA report in `qa/`.

| File | Job |
|---|---|
| `score.js` | The arrangement as data: grid, sections, chords, drum patterns, melody, hits. Used by the browser and by Node. |
| `music.js` | Instruments, reverb, echo and the four stems (browser). |
| `sfx.js` | Renders Tonette's own engine offline, in key (browser). |
| `page.js` | Hands the rendered audio from the browser to Node. |
| `build.mjs` | Orchestrates the render, mastering, SFX and voice, and writes the files. |
| `analyse.mjs` | QA: loudness, peaks, DC offset, correlation, onsets, section energy, PNGs → `qa/report.md`. |
| `wav.mjs`, `ffmpeg.mjs` | WAV read/write and ffmpeg helpers. |

## Output (`promo/assets/audio/`)

| File | Description |
|---|---|
| `music.wav` | Mastered music, 48 kHz, stereo, 24-bit, exactly 1,440,000 frames (30.000 s), −16.0 LUFS, −1.6 dBTP. |
| `stems/drums.wav` | Kick, ravann, maravann, triyang, crashes, risers and sweeps (pre-master level). |
| `stems/bass.wav` | Stepped-triangle chip bass (pre-master level). |
| `stems/chords.wav` | 25 % pulse off-beat plucks, stabs and the breakdown pad (pre-master level). |
| `stems/lead.wav` | Square lead (with the chorus octave double), glockenspiel counter-melody and the breakdown arpeggio (pre-master level). |
| `music.json` | BPM, key, grid (all 60 beats, 15 bars with chords), sections, hits, crashes, risers, rolls, the arpeggio times, the fade and the lead rests. |
| `sfx/like.wav` | Bubble-pop blip: C#5 sliding up into C#6 (speech bubbles at 0.5 s and 28.0 s). |
| `sfx/tap.wav` | Button tap, A4 → A5. |
| `sfx/select.wav` | Choice or chip select, A5 → A6. |
| `sfx/dialog.wav` | Dialogue opens, low F#3 → F#4. |
| `sfx/open.wav` | Panel or tooltip opens, F#4 → F#5. |
| `sfx/expand.wav` | Something expands, C#5 → C#6. |
| `sfx/success.wav` | Success arpeggio A4 E5 B5 ("Correct!"). |
| `sfx/accept.wav` | Right answer, B4 E5. |
| `sfx/achievement.wav` | Milestone fanfare C#4 F#4 B4 E5 A5 (ends on the tonic). |
| `sfx/add.wav` | Something is added, F#5 → F#6. |
| `sfx/type-1.wav` … `type-5.wav` | Key clicks on A3, B3, F#3, C#4 and E3. There are five, one for each letter of "Mersi". |
| `sfx/swipe.wav` | Quick slide blip, E4 → E5. |
| `sfx/step.wav` | Single counter tick, B5 (1/7 … 7/7). |
| `sfx/rate-1.wav` … `rate-7.wav` | Rising pins for the map: B5, C#6, E6, F#6, A6, B6, C#7, each with its octave. |
| `sfx/notify.wav` | Notification, F#5 B5. |
| `sfx/receive.wav` | Incoming message, E5 A5. |
| `sfx/complete.wav` | Task complete, C#5 E5. |
| `sfx/whoosh.wav` | 0.42 s Tonette air whoosh, loudest at 0.26 s: start it 0.26 s before the cut. |
| `sfx/riser-1s.wav` | The music's own 1.0 s riser (noise + A3→A5 pulse sweep), loudest at 0.98 s, ends at 1.000 s: end it on the hit. |
| `voice/bonzour.wav` | "Bonzour" (0.61 s). |
| `voice/kaye-la.wav` | "kaye-la" (0.47 s). |
| `voice/mersi.wav` | "Mersi" (0.56 s). |
| `voice/bonzour-zot-tou.wav` | "Bonzour zot tou" (0.93 s). |
| `voice/NOTICE.txt` | CC BY-NC 4.0 credit and the list of changes, as the speech pack requires. |

All SFX start at sample 0 and decay to digital silence before the file ends.

## Key, tempo and grid

- **A major, A4 = 440 Hz, 120 BPM**, 4/4 with a 12/8 séga shuffle. One beat = 0.5 s = three triplet eighths of ⅙ s. One bar = 2.0 s. There are 15 bars, so bar *n* starts at (*n* − 1) × 2 s.
- Why A major: the game's own button click is a square wave from 660 Hz to 880 Hz (`src/App.tsx:92-94`), which is E5 → A5, the dominant rising to the tonic of A. The promo repeats that interval as its "Bonzour" motif: the lead's pickups into the chorus (15.833 → 16.0) and the button (28.833 → 29.0) are E5 → A5.
- The two-note "E5 → A5" motif and the call-and-response phrasing borrow séga's responsorial song form.

| Bars | Time (s) | Section | What happens |
|---|---|---|---|
| 1–2 | 0–4 | Hook | Ravann "lapel" (call) on 0.0, maravann + triyang, light plucks. Bell hint A5 / C#6 / E6 on 2.0 / 2.5 / 3.0 (the headline words). Riser 3–4, ravann pickup 3.5–4. |
| 3–4 | 4–8 | Explore | **Drop** on 4.0 (crash): full groove, bass, lead call (ends on V). |
| 5–6 | 8–12 | Chat | Same groove, lead answer (ends on I at 11.0). |
| 7–8 | 12–16 | Learn | Lift: plucks double, motif sequenced up a fourth, ravann roll 15.5–16 and riser 15–16. |
| 9–10 | 16–20 | Play | **Chorus** on 16.0 (crash): two chords per bar, extra kicks, lead up an octave and doubled, bell counter-melody. |
| 11–12 | 20–24 | Travel | Chorus repeats (crash on 20.0), ravann roll 23.5–24. |
| 13 | 24–26 | Map | **Breakdown** on 24.0 (impact + down-sweep), drums out. Straight-eighth arpeggio 24.0–25.75, pad, riser 25–26, ravann roll 25.5–26. |
| 14–15 | 26–30 | End card | **Final hit** on 26.0, tag motif 27–28, lead rests 28.0–28.83 (for "Bonzour zot tou!"), **button** on 29.0. Fade 29.5–30.0, silent at 30.0. |

Section loudness after mastering: Hook −22.7, Explore −16.4, Chat −16.3, Learn −15.6, Play −14.2, Travel −14.3, Map −19.3, End card −16.8 LUFS (see `qa/report.md`).

## Score

Notes are `NOTE:length` in triplet eighths (1 = ⅙ s, 3 = one beat, 12 = one bar); `-` is a rest. Every note is diatonic to A major; there are no chromatic notes. The notes outside the chord are:

- **Added sixth on beat 3 of the motif:** F#5 over A (bars 3 and 5) and B5 over D (bar 7).
- **Passing notes in the climbs:** C#5 over E (bars 4 and 6), F#5 and A5 over E (bar 8), E5 over D (bar 10) and C#6 over D (bar 12).
- **Passing notes in the bell's beat-4 answers:** F#6 over E and E6 over D.

| Bar | Chords (one per half bar when two) | Lead | Bell / arpeggio |
|---|---|---|---|
| 1 | A | – | – |
| 2 | A · E | – | bell `A5:3 C#6:3 E6:6` |
| 3 | A | `A4:2 C#5:1 E5:2 C#5:1 F#5:2 E5:1 C#5:3` (call) | – |
| 4 | E | `B4:2 C#5:1 B4:2 G#4:1 E4:5 -:1` (open, on V) | – |
| 5 | A | `A4:2 C#5:1 E5:2 C#5:1 F#5:2 E5:1 C#5:3` (call again) | – |
| 6 | E · A | `B4:2 C#5:1 B4:2 G#4:1 A4:6` (answer, home on I) | – |
| 7 | D | `D5:2 F#5:1 A5:2 F#5:1 B5:2 A5:1 F#5:3` (motif up a fourth) | – |
| 8 | E | `E5:2 F#5:1 G#5:2 A5:1 B5:3 -:2 E5:1` (climb + pickup) | – |
| 9 | A · E | `A5:2 A5:1 C#6:2 A5:1 B5:2 G#5:1 E5:3` | bell `C#6:9 G#6:1 F#6:1 E6:1` |
| 10 | F#m · D | `F#5:2 F#5:1 A5:2 F#5:1 F#5:2 E5:1 D5:2 E5:1` | bell `A5:9 F#6:1 E6:1 D6:1` |
| 11 | A · E | `A5:2 A5:1 C#6:2 A5:1 B5:2 G#5:1 E5:3` | bell `C#6:9 G#6:1 F#6:1 E6:1` |
| 12 | D · E | `F#5:2 A5:1 D6:2 C#6:1 B5:6` | bell `A5:9 E6:1 G#6:1 B6:1` |
| 13 | D · E | – | arpeggio (straight eighths) `F#4 A4 D5 F#5 \| G#5 B5 E6 G#6` → A at 26.0 |
| 14 | A | `A5:6 A4:2 C#5:1 E5:2 C#5:1` (hit, then the tag) | bell `A6:12` |
| 15 | E · A | `-:5 E5:1 A5:2 -:4` (button) | bell `-:6 A6:6` |

- **Lead:** square wave with a gentle 5.5 Hz, ±14 cent vibrato that fades in after 150 ms. In the chorus (bars 9–12), a copy at half level plays an octave below.
- **Bell:** glockenspiel partials 1 : 2.76 : 5.40 : 8.93. It plays a third above the lead on the downbeats and answers the lead's held note with a triplet on beat 4.
- **Chords:** close voicings with smooth voice leading: A = C#4 E4 A4, E = B3 E4 G#4, D = D4 F#4 A4, F#m = C#4 F#4 A4. The pattern `..x..x..x..x` plucks on the last triplet of each beat, which is the shuffle off-beat. The lift and chorus use `.xx.xx.xx.xx`. `X` is a long stab on 26.0 and 29.0, and `P` is the breakdown pad.
- **Bass:** `R-OF-O` per half bar (root, octave, fifth, octave in the long-short lilt). Roots: A2, E2, D2, F#2. It holds roots in the breakdown and on 26.0.
- **Breakdown:** the arpeggio uses straight eighths. Séga moves between duple and ternary time, and straight eighths put the arpeggio on the same 0.25 s grid as the map pins (24.25 … 25.75). Its top note G#6 is the leading tone into the A at 26.0.

### Séga groove

Each 12-character pattern spans one bar of triplet eighths; 24 characters are sextuplets. Key: ravann **O** open boom, **B**/**b** boom, **S**/**s** rim slap; maravann **M** accent, **a** push, **m** soft; triyang **T** open, **t** muted; kick **K**/**k**.

```
ravann    O.sbO.B.sbOs     maravann  MmaMmaMmaMma     triyang  .Tt.Tt.Tt.Tt
kick      K.....K.....  (verse)      K...k.K...k.  (chorus)
roll      B...s.b.O...B...s.ssSSSS  (bars 8 and 12; bar 13 has a roll from 25.5)
```

Sources for the pattern:

- [UNESCO nomination for séga tipik](https://ich.unesco.org/doc/src/26081-EN.pdf): ravann, maravann and triyang; "an ambiguity between duple and ternary rhythms with a syncopated effect (off beats)"; the ravann *lapel* call that opens a séga; the *roulad* roll.
- [Considine 2013, Boston University](https://open.bu.edu/server/api/core/bitstreams/99e10018-6c20-41b2-a3e9-8c50333cf183/content): the ravane plays the main pattern, the maravanne subdivides the beat, and the triangle is struck on weak beats.
- [White-Radhakrishnan 2023, UC Press](https://doi.org/10.1525/9780520393196-015): in a recorded séga tipik, the ravanne stresses 6/8 eighths 1, 3, 4 and 5 (5 most open), and the triangle is open on 2 and 5.
- [Ravanova, "How to play sega"](https://ravanovamusic.com/blog/how-to-play-sega-music/): bass hit on each main beat, slap anticipating the next one, maravanne in groups of three.

How the pattern maps onto a 12/8 bar:

- **Ravann:** a boom on each beat, a slap on the third triplet (anticipating the next beat), and an open boom on the middle triplet of beats 2 and 4. These are eighths 1, 3, 4 and 5 of each 6/8 half.
- **Maravann:** every triplet, accented strong–soft–push, and panned left and right in turn as it is shaken side to side.
- **Triyang:** open on the second triplet of each beat (eighths 2 and 5), muted on the third.

### Instruments from the game (`src/activities/Sega.tsx`)

The game's three sounds are fuller here but use the same core synthesis:

| Sound | In the game | Added for the promo |
|---|---|---|
| Ravann "Boom" | sine 210 → 76 Hz over 90 ms | A second mode at ×1.52, a skin-noise burst and a rim-slap variant (420 → 190 Hz + 2.6 kHz noise). |
| Maravann "Sha" | noise × `sin(i / 160)` | Shaped into a swish (12 ms attack), brightened with a high-pass at 1.8 kHz and +5 dB at 6.5 kHz. |
| Triyang "Ting" | partials 1470 / 2310 / 3640 Hz, 0.44 s ring | A beating twin at 1473.5 Hz, a fourth partial at 5180 Hz and a stick click. The open ring is 0.45 s; the muted strike is 0.07 s. |

Also: a soft kick (160 → 55 Hz) under the ravann, noise crashes, risers and a down-sweep. Every noise source comes from seeded `mulberry32` noise.

### Mix and master

- **Reverb:** one seeded 1.6 s stereo room per stem, through sends, so each stem carries its own reverb and the stems sum to the pre-master mix.
- **Echo:** a ping-pong echo at two triplets (⅓ s) on the lead and the arpeggio.
- **Stem level:** the stems are scaled by one common gain, so neither any stem nor their sum peaks above −3 dBFS.
- **Master (ffmpeg):** a 25 Hz high-pass, then `acompressor` (−18 dBFS threshold, 2:1, RMS, 20/200 ms) as gentle bus glue. Then gain and `alimiter` (3 ms look-ahead, latency compensated, so timing does not shift). This repeats until the result is −16.0 ± 0.1 LUFS and ≤ −1.5 dBTP.

## Tonette SFX: preset and tuning

**Preset: Arcade** (Tonette 0.1.5, MIT), for every sound. I compared it with Bubble using Tonette's own settings:

| Preset | Wave | Sounds that glide | Average share of each note spent gliding |
|---|---|---|---|
| Bubble | sine | 17 of 17 (each rises 9 semitones) | 86 % |
| Arcade | 25 % pulse | 4 of 17 (like, dialog, open, expand) | 11 % |

Arcade wins for three reasons:

- It is a console pulse wave that jumps up an octave, which is what the game's own square-wave click does (660 → 880 Hz).
- It fits the chiptune score.
- 13 of its 17 sounds hold a steady pitch, so they can sit in the key. Bubble's sounds glide for most of their length, so they never settle on a note of the scale.

**How the SFX match the key:** I transposed the SFX and kept the music in A major. Tonette tunes all 44 sounds to one major pentatonic scale built on Tap's pitch. In Arcade, Tap is 520 Hz, about 11 cents below C5. For each sound, `sfx.js` finds its scale step above Tap. It then calls Tonette's own `schedule(ctx, sound, 0, { transpose })` with a fractional `transpose` that puts that step exactly on equal-tempered A major, with Tap on A4. Every SFX therefore uses the A major pentatonic (A B C# E F#). The QA report shows each first note 0 cents from A440 equal temperament.

- **Rate notes:** `rate-1` … `rate-7` add Tonette's own `up('rate', n)` steps (0, 2, 5, 7, 10, 12, 14 semitones).
- **Type notes:** `type-1` … `type-5` move through pentatonic neighbours.

**How it renders:** the renderer imports Tonette's engine and preset resolver (`shared-6WIHRHAR.js`, `shared-DDXQ5YNY.js`) from the exactly pinned package. It renders the way the panel does, with `Math.random` seeded and `vary: 0`, but at 48 kHz. One common gain (+11.8 dB) brings the loudest sound to −3 dBFS and keeps Tonette's own balance between sounds. `whoosh` is a custom Tonette sound in the style of the Air preset. `riser-1s` comes from the music's riser code.

## Voice

The four clips come from the game's speech pack through `src/speech-index.json`:

| Clip | Source file |
|---|---|
| `bonzour` | `speech/f03e77dffee7cc9e.mp3` |
| `kaye-la` | `speech/70c333033c3c3172.mp3` |
| `mersi` | `speech/ad4201358cf5a34b.mp3` |
| `bonzour zot tou` | `speech/23ca1176aaf95ac0.mp3` |

Processing: resampled from 16 kHz mono MP3 to 48 kHz stereo 24-bit WAV, with silence trimmed (10 ms kept before the speech and 50 ms after, with short fades). The `kaye-la` source starts with 0.7 s of faint synthesis noise (−43 dB, about 30 dB below the word) and a pause, so its trim uses a threshold of −35 dB instead of −45 dB. Each clip is normalised to −16 LUFS, with true peak at −3 to −7.6 dBTP. The pack is synthetic MMS-TTS speech under **CC BY-NC 4.0 (non-commercial)**, and `voice/NOTICE.txt` must stay with the clips.

## QA

`npm run build` writes `qa/report.md` (with `report.json`), `qa/waveform.png` and `qa/spectrogram.png`. The waveform rows are music, drums, bass, chords and lead, with one grid line per bar. Current results:

- **Music:** −16.0 LUFS, −1.6 dBTP, sample peak −2.2 dBFS, 0 clipped samples (astats flat factor 0), DC offset 0.00002, stereo correlation 0.95. The last 10 ms are at −88 dBFS.
- **Grid:** the onset of every downbeat (0, 2, … 28 and 29 s) is within 0.75 ms of the grid in both the drums stem and the music. All 40 beats of bars 3–12 are within 1.5 ms.
  - Method: energy flux over 15 ms windows. That spans a full period of D2, the lowest downbeat note, so waveform phase cannot move the onset.
  - Cross-correlation finds the master 0 samples from the stem sum at 4, 16, 24, 26 and 29 s, so mastering does not shift time.
- **SFX:** sample peaks −3.0 to −12.6 dBFS. The rate notes differ in peak because of the pulse wave's band-limited shape; their RMS levels are within 2.4 dB.

## Limits

- **Determinism:** there is no randomness; all noise is seeded, and the notes, timing and levels are the same on every run. The samples are not always bit-identical, as two back-to-back builds showed:
  - `music.json`, the voice clips and most SFX were bit-identical.
  - The four stems differed by at most 1 LSB at 24 bits (1.2e-7, −138 dBFS). The success and achievement SFX differed by at most 4 LSB (4.8e-7, −126 dBFS).
  - `music.wav` differed by at most 1.8e-4 (−75 dBFS), at isolated peaks where the compressor and limiter amplify those 1-LSB input differences.
  - Replacing the reverb with a plain gain did not remove the differences, so the cause is in Chromium's Web Audio rendering (probably floating-point order), not in the score or the seeds. It was not traced further.
- **Tonette internals:** Tonette's offline renderer is not a public API. The two module paths are hashed chunk names, valid for `tonette@0.1.5` only, which is why the version is pinned exactly.
- **Not heard:** nobody has listened to this audio. The quality claims rest on the measurements and images in `qa/`.
