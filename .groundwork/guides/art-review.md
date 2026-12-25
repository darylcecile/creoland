# Optional screen review

After the committee inspects the current phone and desktop captures, save one JSON object in `.groundwork/tmp/art-review.json`:

- `status`: the actual verdict (`passed`, `failed` or `inconclusive`).
- `observed`: the reviewers, inspected states, concrete findings and any gaps. For `screens`, include seasonal art, movement, dialogue and inventory.
- `evidence`: an array of exact inspected PNG, JPEG or WebP paths, absolute or relative to the project root. Use immutable copies from the capture run.

For the final planned run, include `art-review` alongside the other selected checks. With no check names, Groundwork selects all checks:

```sh
CREOLAND_ART_REVIEW=.groundwork/tmp/art-review.json groundwork verify --plan .groundwork/plans/creoland.json
```

For `word-audio`, inspect current phone and desktop captures of a story exchange and a multiword Study option before and after tapping a word. Assess how clearly players can identify tappable words and the separate answer action. Check wrapping, spacing, focus visibility and clipping. Compare the captures with `play` events for playback and selection. Screenshots alone cannot establish pronunciation quality. Save the same JSON fields in `.groundwork/tmp/word-audio-review.json`.

```sh
CREOLAND_ART_REVIEW=.groundwork/tmp/word-audio-review.json groundwork verify build game sound play speech art-review --fresh --plan .groundwork/plans/language-deployment.json
```

The driver reads the review requirement ID from `GROUNDWORK_PLAN`. Use the variable only for that invocation. Without it the driver reports zero files and supplies no review. If the plan explicitly binds `art-review` but input is missing, the check is inconclusive. Obtain a new inspection if the UI or captures change.
