# Typed replies

Call `matchesReply(input, lesson.answers)` from `../language` for typed answers.
Show `lesson.answers[0]` as the standard spelling after the attempt. Keep choice
grading separate. The matcher runs locally and does not change the lesson.

Write complete acceptable replies in the list. For example, `['Mo bien.', 'Mo bien, mersi.']`
accepts `mo byin` and `mo bien merci`. The second answer is necessary because
`mersi` adds a word. List other valid phrasing, word order and verb forms the
same way. Use standard word boundaries in each answer.

The matcher ignores case, accents, ordinary sentence punctuation and typed word boundaries. It
uses a few regular spelling correspondences and a bounded list of word variants.
`Bonjour`, `bon zour` and `bonzur` all match `Bonzur`. `Mo pa kontan` and
`Mo ti kontan` do not match `Mo kontan`. A spelling match cannot distinguish
homophones or assess a recording. Add an unusual spelling to one lesson if it
would change the meaning in another context.

`Si ou ple` and `silvouple` are accepted ways to write “please”; `dime` and
`demin` mean “tomorrow”. `Wit` is the teaching spelling for eight; `uit` is
accepted as learner input. After `mo`, `to`, `li`, `nou` or `ou`, the perfect
marker `finn` can also be written `inn` or `’nn`: `Mo’nn koup delo` matches
`Mo finn koup delo`. The pronoun and marker must still be present. `Mo koup
delo` does not match, and `fin` (“hunger”) stays distinct from `finn`.

When a lesson permits digits, list the numeric answer explicitly. Digit groups
retain their signs and numeric punctuation. `500gram` matches `500 gram`, but
`5.00 gram` and `5 00 gram` do not. No conversion from digits to words is implied.

## References

- Akademi Kreol Morisien, [Lortograf Kreol Morisien](https://education.govmu.org/Documents/Documents/Publications/Lortograf%20Kreol%20Morisien.pdf), §§4.2.8 and 5: `i` and `y`, oral and nasal vowels.
- Akademi Kreol Morisien, [Gramer Kreol Morisien](https://education.govmu.org/Documents/Documents/Publications/GRAMER%20KREOL%20MORISIEN%202211.pdf), §§3.1.7 and 3.2.5 (`si ou ple`), §4.2.3(a) (`demin / dime`), the entry “Marker finn / inn / ’nn + verb”, and §5.2 (`kot`, `sort` and `sorti` in context).
- Baker and Kriegel, [APiCS: Mauritian Creole](https://apics-online.info/surveys/55), §§3–4 and 6: writing systems, sounds, verb forms, tense, aspect and negation.

The spelling variants are input allowances for learners. The references describe
the language and do not endorse every variant as standard spelling.
