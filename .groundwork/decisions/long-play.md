# Community projects after the broadcast

Status: accepted design. Runtime sampling and human timing are separate verification tasks. See [game boundary](game-boundary.md) and [research](../research/game-language.md).

## Play and resume

Core starts the campaign with all seven districts open. It owns transport, position, dialogue, grading, rewards and saving. Each job has a sponsor, a field partner and a handoff in three districts. Use the bus or roads at any time. The journal names the next person or site. A site can hold a new clue after its one-time discovery reward. No trip, wait, claim, or elapsed interval awards campaign progress by itself.

The schedule interleaves 12 teams. Return to the same sponsor every 12 commissions until their six jobs are done. The first three jobs lead to a trial. The next three lead to release. A team card keeps its latest project, relationship, referral and cumulative delivery count. One project earns Partner, ten earn Steward. The tour card tracks overall progress. These are journal outcomes; the map does not gain new buildings.

The sponsor introduces the project and invites the player to record fictional scenes for radio listeners. Each scene opens with its topic and setting. Each handoff names the next contact, district and purpose. Two ordered conversations, a warm-up and two quiz clips supply at least 13 distinct Kreol exercises per job. Start with level 1–2 material. The ceiling rises every 12 jobs until all five levels are available. The sponsor favours themes related to the project or portfolio, with a fallback to available scenes. The partner cycles through the topic deck. The offset changes each lap to rotate speakers across teams.

The crew log and field report each require a separate decision. Each shows the evidence and three direct choices. An incorrect choice gives a hint and a free retry. A correct choice confirms the result and gives directions. These lessons have IDs `crew-plan-<adventureId>-role` and `crew-plan-<adventureId>-change`. Exclude them from voice practice, language scores, mastery, turn counts, topic history and review. Only the final filing step grants the commission reward.

Kreol errors trigger free retries, a referral to a different handoff district on the next job, and priority recall of missed lines. With a referral, the producer coaches the review line before the other quiz clip. Otherwise, recall favours overdue skills in other contexts. Mastery counts graded replies, including assisted answers. It does not measure independent speaking proficiency.

Save one adventure and its step, counters by skill, up to 13 milestone cards, and up to 32 recent entries. Plain entries are topic labels. `!` marks current errors and `?` marks pending review. Core stores transitions with rewards. Reload keeps the saved route and step, including older adventures without separate decisions. `valid` restores Kreol exercises from the current pack by stable ID so text corrections preserve progress. Changing or removing IDs still requires migration. Generated decisions retain their saved choices and answer. Validation checks their adventure ID, discovery target type and choice structure. Verify target membership separately against `Content`.

## Capacity ledger

| Unit | Design count | What repeats |
| --- | ---: | --- |
| Portfolios × concrete outcomes | 12 × 20 = 240 | Each outcome belongs to one team. |
| Job briefs | 12 × 6 = 72 | Each team's six briefs apply to all its outcomes. |
| Base tour | 240 × 6 = 1,440 commissions | Each combines an outcome and a job. |
| Operational decisions | 8 roles and 16 changes | These are authored rule sets with generated data, not separate scripts per outcome. |
| Scheduled combinations | 1,440 × 8 × 16 = 184,320 | Counts one occurrence per outcome, job, role and change. After 128 tours the combinations recur. Play continues. |
| Language content | 144 topics expected, at least five turns per topic | The same bank supplies both conversations, the warm-up and quiz clips. Count actual exchanges separately in verification. |

For one seed, hold the base job fixed. The tour number modulo eight visits all roles. Every eight tours advance the change for each role by one modulo sixteen. Route, order, numeric data, identity, extra attempts and pronunciation variants do not multiply the ledger. The 184,320 combinations reuse authored material extensively. They are not 184,320 unique stories or reviewed conversations. Independent editorial review, sustained engagement and drop-off are unmeasured.

At five turns per conversation, each job has 13 graded Kreol replies and two crew decisions. The schedule offers 2,396,160 Kreol replies. The 1,440-hour target requires 28.125 active seconds per job on average. At 2, 3 or 5 seconds per Kreol reply alone, the projection is 1,331.2, 1,996.8 or 3,328 hours respectively. These are sensitivity examples. They include repeated practice and exclude crew decisions, travel, inspections, retries, the main story, side activities and idle time. They do not establish a minimum human duration. No processing time from a simulation counts as play. Only positive activity deltas supplied by the foreground sampler affect `activeMs`; neither grades nor progression read this counter.

## Independent sampling

1. Use the integrated [game driver](../scripts/game.ts) with `groundwork verify --plan .groundwork/plans/creoland.json` after integration. Inspect its seed, example routes, ordered answer counts, topics, levels, modes, rewards, resume and active-time evidence. Inspect the browser evidence for hidden and idle intervals.
2. For exhaustive schedule coverage, import `assignment` from `src/campaign/adventures.ts`. For seed 17 and `i` from 0 through 184319, collect `[team.name, outcome, job, role.name, change.name]` as JSON keys. Expect 184,320 keys. Compare key 0 with key 184320. No random draws or saves are needed for this enumeration.
3. For representative live transitions use `campaign.initial()`, `start` and the actual `content`, seed 17 and all district IDs unlocked. Test the normal path and a second path with one wrong first reply. Move the context to each step's district. Verify its name and ID against the NPC or discovery list. Send `answer` with its lesson ID and grade or `interact` with its target. JSON round-trip at each step and validate. Check that only the final transition grants the reward. Compare handoff districts and review lines on the next job. For later samples, call `generate` with `completed` set to 35, 36, 1439, 1440, 11520, 184319 and 184320; this samples the schedule with empty history only.
4. Before claiming observed duration, time novice and returning players across portfolios and input modes. Record active seconds, successful jobs, assistance, repeated material and abandonment separately. Compare the distribution with the break-even rate. Retain the measured sample size and limits.
