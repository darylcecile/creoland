# Browser play

Use Node 24, the project dependencies, and `agent-browser` with Chromium. Run `groundwork verify play` from the project root. The required build supplies `dist`. To reproduce the browser check alone after a current `npm run build`, run:

```sh
GROUNDWORK_EVIDENCE_DIR="$(mktemp -d)" node .groundwork/scripts/play.mjs
```

The [driver](../scripts/play.mjs) serves `dist` on a temporary loopback port. Each viewport uses a new named session with a fake microphone. The driver closes its sessions and preview server. It reads the [profile](../../src/game/profiles.ts) without writing fixtures.

- At 390×844 and 1365×850, inspect the first rendered world. Talk to Lina. On mobile, tap her greeting to switch to English in place, then back to Kreol. Open **Words** and tap **Bienveni**. Tap **Bonzour** in the reply before choosing **Bonzour!**. On desktop, focus the answer button and press Enter.
- On mobile, check that **Bonzour** plays its audio and shows an English tooltip with “hello”. Inspect `mobile-dialogue-words.png` and `mobile.json` → `meaning` before the answer is submitted.
- Introduce yourself. Check your name in Lina’s welcome and the notebook in the story. Type **Wi!** to help with the radio show. On mobile, switch the welcome to English and back. Confirm your name and typed reply remain. Select **Check**, then **Continue**.
- On mobile, submit **Orevwar**, check the hint and select **Try again**. Type **Mersi**. Switch the notebook line to English and back. Confirm **Mersi** remains. Submit with **Check** on mobile or Enter on desktop. Check that each accepted answer appears after **You:** and Lina responds.
- Select **Continue**. Answer **Kot ou sorti?** by typing **Mo sorti Flak.** on mobile or selecting **✓** beside **Rodrig** on desktop. Check your reply and Lina’s welcome. Select **Continue** and confirm the next objective names Mira.
- On mobile, tap **manier** in the Study choice **Ki manier?**, then tap the row padding to hear the full phrase before selecting it with **✓**. Each word must leave the answer enabled and quest and Study progress unchanged. Check `mobile.json` → `audio` for playback of each word and the full phrase from both `studyRow` and Listen. The driver matches each path against the [speech index](../../src/speech-index.json). Inspect `mobile-dialogue-words.png` and `mobile-study-words.png` for the word and answer controls.
- Open Map and Bag. Move left with the touch pad on mobile and ArrowLeft on desktop. Reload and compare the seed, player, quest and practice data. Check the resumed objective and confirm that the local map marker moved left from its starting position.
- On mobile, open Journal → Study. Check the 144 topic names. Answer the first exchange in **Holding a conversation**. Request the synthetic example and record a rehearsal. The comparison question must appear after recording playback ends. Confirm the comparison. Open Activities → Séga practice. Tap **ravann** to hear the instrument name. The first cue must remain current. Play the displayed cues with the percussion pads. After reload, inspect Progress for the round, rehearsal and Study score. Check that Study offers **Continue** with one of five exchanges done and opens the second exchange.

Compare `mobile.json` and `desktop.json` with their viewport screenshots. Inspect art, control placement, text wrapping and overlay clipping separately. The canvas colour count and gold quest marker only check rendering readiness. The reference request and replay controls cannot establish pronunciation or audible quality. The driver checks that positive active time survives reload. It does not measure idle or hidden time.

## Standalone OpenCode preview (manual)

After the web build, run `node tools/portable.mjs`. Open `dist/Play.html` in OpenCode’s embedded file preview. Greet Lina and introduce yourself. Submit `Wi!` to help with the radio show. Select **Continue**. At **Thank Lina for the notebook**, type `Mersi` and click **Check**. Confirm correct feedback. Select **Continue**, answer **Kot ou sorti?** and continue to the objective naming Mira. Save and inspect screenshots of the entered reply and result. Check the embedded console for blocked form submissions. Keep the sandbox unchanged. Do not add `allow-forms`.

## Active time

Run `GROUNDWORK_EVIDENCE_DIR="$(mktemp -d)" bun .groundwork/scripts/clock.ts` for the separate `clock` check. It mounts the [UI sampler](../../src/ui/activity.ts) with simulated React hooks, browser events, focus and monotonic time. Compare the expected and dispatched milliseconds in `clock.json`. This checks foreground movement, the 15-second idle cutoff, blur, hidden time and resumption after fresh input. The browser check covers persistence. The simulated check does not measure elapsed gameplay or browser event delivery.
