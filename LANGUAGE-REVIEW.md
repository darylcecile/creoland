# Mauritian Kreol in Creoland

At the food stall, the label says **San pima** (“without chilli”). When Sam asks if his lunch contains chilli, **Non, pena** (“No, there isn’t any”) answers his question. Both work here. The English prompt gives you a reason to speak. An everyday reply can be much shorter than a literal translation.

## Who are you talking to?

| Situation | Example | What to listen for |
|---|---|---|
| Inviting Jo, a new acquaintance | `Ou kapav vinn ar mwa?` | `Ou` is a respectful way to address one person you have just met. |
| Inviting a close friend | `To kapav vinn ar mwa?` | `To` signals familiarity. Use `twa` after `kot` in `kot twa` (“at your place”). |
| Greeting the studio team | `Bonzour zot tou!` | “Good morning, everyone!” `Zot tou` includes the whole group. The [MIE Grade 9 lesson](https://web.mie.ac.mu/wp-content/uploads/2025/06/TEACHER_G9lessons-1-5.pdf) gives another greeting: `Bonzour tou dimounn!` |

These choices depend on the relationship. Family members can also use `ou`. A short question can be polite: `Mo kapav rantre?` (“Can I come in?”) relies on intonation. `Eski mo kapav rantre?` signals the question from the start.

After a correct answer, open **Another way to say it** where available. The [35 pairs](src/language/variants.ts) compare address, emphasis, word order and other ways to express the same idea. For example, `Ou kapav ed mwa, silvouple?` asks for help. `Ou kapav donn mwa enn koudme, silvouple?` asks someone to give you a hand. The comparisons are for practice. Each lesson has its own list of accepted replies.

## Practice chat

In **Introducing yourself**, tell Lina and the team `Mo apel` followed by your name. In **Giving a compliment**, Claude shows you a painting of the lagoon. Both replies fit the task:

- `Mo bien kontan to tablo.` — “I really like your painting.” This praises the whole work.
- `Mo bien kontan bann kouler-la.` — “I really like the colours.” This singles out one detail.

[Défi Media](https://defimedia.info/sortie-de-la-bande-annonce-du-film-saj-sir-anerood-jugnauth-mo-bien-kontan-li-zoli) quotes `Mo bien kontan, li zoli` as a reaction to a film trailer. It illustrates appreciation. The painting examples are from the lesson.

## Recall in the main story

At a first meeting, listen for what the person asks. Answer `Ki manier?` with `Mo bien, mersi.` For `Kouma ou apele?`, say `Mo apel` followed by the name you gave Lina.

- **Jo to Dev:** You asked Jo `Ou kapav vinn ar mwa?` Now you need Dev’s permission to record the griddle. Change the subject to `mo`: `Mo kapav anrezistre?`
- **Dev to Pia:** Dev orders `De dholl puri ek de banann.` Pia sells the fruit. When she asks `Komie ou bizin?`, give only her part of the order: `De banann.`
- **Sara to Yann:** Sara tells you the market is beside the river. The path is flooded. Ask Yann the same question, `Kot bazar ete?`, so he can show you the market on his map.
- **May to Jay:** May needs the new departure time. Jay needs the destination too for his radio announcement: `Bis pou lepor pou ale a diz er.`

## What the review covered

- [Eight study packs](src/campaign/packs), each with 18 topics: **722 exchanges** across Beginner, Home, Intermediate, Services, Advanced, Society, Culture and Nature. The review included prompts, answers, wrong choices, hints, feedback and speech scripts.
- [Main story](src/game/content/broadcast.ts) and [side quests](src/game/content/neighbours.ts): **78 quest steps**. A main story step can include [extra conversation turns](src/game/content/openings.ts). Each turn can require a separate reply.
- [Island content](src/game/content/island.ts): **112 residents**, **21 discoveries** and **22 items**. [Four activities](src/activities): market orders, cooking, séga rhythms and festival directions.

## Selected changes to the teaching examples

| Context | Earlier wording | Current model | Why it matters |
|---|---|---|---|
| Catching up | `Ki nouvo?` | `Ki nouvel?` | Ask for the person’s news. The lesson also accepts `Ki ena de nouvo?` |
| Finding the broom | `Kot bale-la ete?` | `Kot balie-la ete?` | Listen for the glide in [the word for broom](https://www.lalitmauritius.org/D/dictionary.html?letter=b). |
| Waiting for a bus | `vinn minit` | `vin minit` | `Vin` means twenty. `Vinn` can mean “come”. |
| Ordering alouda | `Mwin siro, san laglas.` | `Mwins siro, san glason.` | [Mwins](https://proceedings.hpsg.xyz/article/download/822/1128) refers to the quantity of syrup. `Glason` specifies ice cubes. |
| Giving a location | `Kot are bis.` | `Kot bistop.` | `Bistop` names the [bus stop](https://boukiebanane.com/training-in-bilingual-literacy/). The longer reply remains available. |
| School summary | `mo prop bann mo` | `mo prop mo` | “My own words” follows the schoolbook pattern `dan to prop mo`. |
| Fishing | `mo lalinn` | `mo lalign` | The lesson prefers `lalign` for [fishing line](https://www.lalitmauritius.org/en/dictionary.html?letter=l). It also accepts `lalinn`, a documented fishing term that can mean “moon” in other contexts. |
| Waterfall warning | `bann ros-la glise` | `bann ros-la glisan` | [Glisan](https://www.lalitmauritius.org/D/dictionary.html?letter=g) describes slippery rocks. `Glise` means to slip or slide. |
| Cane juice and market fruit | `Zis kann`, `anana` | `Zi kann`, `zanana` | [Zi](https://www.lalitmauritius.org/en/dictionary.html?letter=z) means juice; `zis` can mean “only”. The initial `z` belongs to `zanana` (pineapple). |

## Sounds and typed answers

- **Vowels and consonants:** `fin` (hunger) has a nasal vowel. In `finn` (completed action), you hear the final `n`. Compare `Kot ou reste?` and `Ou res kot?` (“Where do you live?”). The final vowel in `reste` is part of the verb form. In `dez an` (“two years”), the `z` links `de` to `an`.
- **Contractions:** `Mo finn koup delo.` and `Mo’nn koup delo.` both tell the plumber you have shut off the water. The short `’nn` keeps the completed meaning. The [typed reply rules](src/language/README.md) also allow `mo inn`, `si ou ple` for `silvouple`, and `dime` for `demin`.
- **Quantities:** A lesson must list a digit answer to accept it. For `500 gram exak`, `500gram exak` works. `5.00 gram exak`, `5 00 gram exak` and `-500 gram exak` do not. The [matcher](src/language/index.ts) checks digit groups and signs before ignoring word spacing.

## Sources and their limits

- Akademi Kreol Morisien: [Gramer Kreol Morisien](https://education.govmu.org/Documents/Documents/Publications/GRAMER%20KREOL%20MORISIEN%202211.pdf), chapters 3–4, covers address and `finn / inn / ’nn`. [Lortograf Kreol Morisien](https://education.govmu.org/Documents/Documents/Publications/Lortograf%20Kreol%20Morisien.pdf), 2011 edition, §§4–6 and Annex 3, covers sounds, linking consonants and numbers.
- Mauritius Institute of Education (MIE): [Grade 11, p. 41](https://fliphtml5.com/eisr/gsum/KM_Grade_11_2) illustrates verb forms. [Grades 12–13](https://web.mie.ac.mu/wp-content/uploads/2025/11/Grade-12-13-KM.pdf) uses `dan to prop mo` in comprehension questions.
- Baker and Kriegel, [APiCS: Mauritian Creole](https://apics-online.info/surveys/55), §§4, 6 and 9, describes nasal vowels, `pima`, verb forms and question intonation. The [Ledikasyon pu Travayer (LPT) dictionary](https://www.lalitmauritius.org/en/dictionary.html) gives local meanings in its own spelling system.
- In the [Roche Terre conversation transcript, pp. 1–2](https://s3.nexus.mpcdf.mpg.de/eva-dlce-apics/191493f3507ebda9a9631cb88e7681ef.pdf), the question `Porlwì sá?` gets a one-word reply, `Partù.` This family conversation shows how speakers use shared context. It cannot establish which wording is most common across Mauritius.

## Questions for Mauritian listeners

The [voice examples](tools/speech/README.md) are synthetic. This review covers written material and speech scripts. Pronunciation and natural delivery still need fluent listeners. Listen without the caption first, write down what you hear, then compare it with the scene.

- Can you hear the difference between a question and a statement without `eski`? Are the pauses clear when a warning is followed by permission?
- Do the quantities, negative words and final consonants come through at normal speed? How would you say “twenty years” in a full sentence?
- How do local speakers pronounce names such as Jo and Jay, loanwords such as `bistop`, and cultural terms such as `Geet-Gawai`? Do the clips preserve those sounds?
- At a stall, would you ask for `Pima apar, silvouple` or `Met pima-la apar, silvouple`? Which would you use with a familiar seller? Record the situation as well as the preference.
