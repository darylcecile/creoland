# Local Morisyen examples and answer grading

**Status:** Accepted.

Players need repeatable exercises and private spoken practice without a service account. Use authored replies, bundled speech examples and local microphone playback. Gameplay requires no runtime credentials, remote voice service or runtime LLM.

[Typed grading](../../src/language/index.ts) matches complete replies against lesson alternatives using spelling rules and word-specific variants. It can miss valid paraphrases. Add reviewed alternatives to the lesson. [Speech playback](../../src/speech.ts) looks up bundled clips by normalised phrase. Record only with permission. Keep recordings local for replay and comparison with the example. The learner assesses their speech. A completed rehearsal records participation and carries no automatic pronunciation score.

The optional synthetic examples use [MMS-TTS Morisyen](https://huggingface.co/facebook/mms-tts-mfe), a [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) model. Reserve this pack for non-commercial use. Keep [the notice](../../public/speech/NOTICE.txt) with the clips. Ask a fluent speaker to review pronunciation and phrasing before educational use.

For distribution that requires different rights, replace the pack with permitted recordings in `public/speech/`. Update `src/speech-index.json` paths and credits, remove superseded clips, and rebuild. Check playback against the corresponding prompts. To omit examples, set the index to `{}` and exclude `public/speech/` from the build. Preserve original recordings separately from generated files. See [speech tooling](../../tools/speech/README.md).
