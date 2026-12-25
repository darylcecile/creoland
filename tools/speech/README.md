# Local Morisyen speech

The optional `public/speech/` pack contains synthetic speech. Keep [NOTICE.txt](../../public/speech/NOTICE.txt) with the clips. Facebook's [MMS-TTS Morisyen](https://huggingface.co/facebook/mms-tts-mfe) model is licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Creoland reserves this pack for non-commercial use. Have a fluent speaker check pronunciation and phrasing before teaching with it.

## Generate clips

Use `uv`, Python 3.12 and FFmpeg with `libmp3lame`. Run from the project root. The initial setup needs internet access for the pinned checkpoint, JSON data and Python wheels. Keep the temporary directory for later batches.

```sh
MFE=$(mktemp -d)
export UV_CACHE_DIR="$MFE/uv" HF_HOME="$MFE/hf" HF_HUB_OFFLINE=1
base=https://huggingface.co/facebook/mms-tts-mfe/resolve/afff5f71d99bbb3bc7f50a56d0437ceab7eea6d8
curl -fsSL --retry 2 "$base/{config.json,tokenizer_config.json,special_tokens_map.json,vocab.json,model.safetensors}" -o "$MFE/#1"
uv run --no-project --no-build --python 3.12 tools/speech/generate.py "$MFE" tools/speech/starter.tsv
```

For another batch, supply one or more UTF-8 files with one Morisyen phrase per line. In column two, after a tab, optionally specify how to say it using the model vocabulary. For example, spell out numbers. Keep English instructions out of this list. The generator checks the weights, uses CPU inference with seed 42 per phrase, and merges the results into `src/speech-index.json`. Existing MP3s are reused unless you pass `--force`. With the same temporary directory and dependencies, run offline:

```sh
bun tools/speech/phrases.ts > "$MFE/phrases.tsv"
uv run --offline --no-project --no-build --python 3.12 tools/speech/generate.py "$MFE" "$MFE/phrases.tsv"
```

Repeat these two commands after edits to campaign or story lessons, NPC greetings or activities. The extractor includes isolated words from accepted answers, choices and stimuli. It uses the shared language segments for mixed text. Keep the static PersonalReply lines and extra activity labels in `phrases.ts` in sync with those components. Never supply learner input. Review new spellings before synthesis. Changes to spoken words produce a new MP3 path. Removed phrases and old files remain until you remove them explicitly.

The browser loads only a text-to-path index with the app. It requests an MP3 when the learner plays it. Words that share the same pronunciation can share an MP3. No model runs in the browser.

The model cannot read punctuation. The generator renders separate sentences and inserts 150 ms of silence between them, in addition to the natural pauses. A question mark alone does not change the voice's intonation. Have a fluent speaker review question melody, contractions, names and number pronunciations. Replace ambiguous clips with approved recordings.

`hasSpeech` checks the bundled index. `playSpeech` stops any current clip and resolves on completion or cancellation. Playback errors reject the promise so the caller can offer a retry. The app uses no voice service. To omit speech, set the index to `{}` and exclude `public/speech/`. To replace clips, put permitted recordings in that directory, update the indexed paths and credits, and remove unused MP3s. Keep a separate copy of human recordings; regeneration can replace generated paths.
