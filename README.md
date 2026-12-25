# Creoland

Practise Mauritian Creole (Morisyen) as you help Lina make a radio show across seven districts. Creoland uses original pixel art. You can play without an account.

<img width="1920" height="1080" alt="f-3 2" src="https://github.com/user-attachments/assets/d3e12d6e-5cc2-4512-914d-69ed0f7c5f4e" />


## Open the game

If you have the portable build, open **`dist/Play.html`** in a browser. You can play offline. For reliable saves, return to the same web address in the same browser profile. An in-app preview may use fresh storage when you rebuild the portable file. Microphone practice needs a secure page such as HTTPS or `localhost` and permission to record. Some previews block microphone access.

To run from source, use Node.js 24. Run `npm ci` in the project folder, then choose one option:

- **Local:** Run `npm run dev` and open the local address it prints.
- **Web:** Run `npm run build`. Serve the contents of `dist/` as static files at the site root (`/`).
- **Portable:** Run `npm run build`, then `node tools/portable.mjs`. Open the resulting `dist/Play.html`.

## Your first broadcast

1. Step off the ferry in **Coconut Cove** and greet Lina with **Bonzour!** (hello).
2. Choose **Continue**. Enter just your name after **Mo apel** and select **Introduce myself**. Your profile name stays the same.
3. When Lina asks you to help with the show, reply **Wi!** (yes). Thank her for the notebook with **Mersi**. For **Kot ou sorti?** (Where are you from?), choose an example or type your own answer and select **Reply**.
4. Greet Mira at the coconut stall. Introduce yourself and ask who repairs boats. Greet Jo and ask him to walk back to Lina’s shed with you.
5. At the microphone, greet all the listeners with **Bonzour zot tou!** (Hello, everyone!). This completes the first quest for 100 XP and opens **Cane Crossroads**.

Follow the speaker labels in the script. **You** marks your part, including lines written for you. Read the directions for where to go next. Quest rewards are listed separately from the dialogue.

**Touch:** Tap the ground to walk or drag on the direction pad. When you get close, tap the person's name or the action button. Tap the objective to open the Journal.

**Keyboard:** Move with **WASD** or the **arrow keys**. Press **E** or **Space** to interact. Use **M** for Map, **J** for Journal, **B** for Bag and **Esc** to close a panel.

**Mac:** If holding a letter opens the accent menu, use the **arrow keys** to move. The game cannot reliably block this menu in an embedded browser.

## Explore the island

- **Map → Island** shows the XP needed for each district. Use **Local map** to find people, road signs and the bus stop.
- **Travel:** Walk or cycle to a neighbouring open district for free. The bus costs Rs 3 to any other open district. In Ebony Ridge, ask Ravi to borrow a bicycle for free or buy one for Rs 120.
- **Bag** shows your rupees and items. Use food for a temporary speed boost. Select the bicycle to ride or dismount.
- **Seasons** start dry and alternate between dry and wet. The season changes after any four completed quests, new discoveries, completed adventures or activity rounds combined.

<img width="1365" height="850" alt="desktop-translation" src="https://github.com/user-attachments/assets/ef399f87-d500-4449-9ca1-dc5b4f164b59" />


## Use the Journal

- **Quests:** Check your next step and available side quests. After the main story, follow the next adventure here. Each completed adventure leads to another. Places and lessons can repeat.
- **Study:** Search for a topic at any time. Choose **Continue** to resume at the first unfinished exchange. Earn XP the first time you answer each exchange correctly.
- **Activities:** Fill a market order, prepare a dish, repeat a séga rhythm or follow festival directions in Creole.
- **Progress:** Review scores, milestones and active time. The timer pauses when the game loses focus or after 15 seconds of inactivity. **1,440 hours** is a personal practice goal. It does not guarantee that much unique content or any level of proficiency.

## Listen, speak and type

Tap a story line or sign to switch between Kreol and English. The speaker button plays the Kreol phrase in either view. Where available, turn on **Words**. **Tap a highlighted word to hear it and see its English meaning in a tooltip.** Turn **Words** off to switch languages again.

When someone asks your name, type **Mo apel** followed by the name you gave Lina. Ask Dev **Mo kapav anrezistre?** (May I record?) before recording the griddle. Remember his order when Pia asks how much fruit you need. For typed story replies, open **Hint** or **Show a model reply** if you need help.

For extra practice, choose **Optional practice chat** with a resident. Try **Introducing yourself** with Lina or **Giving a compliment** with Claude. In a role-play, check whom to address. For example, Rina plays Lina and then Ravi at the neighbourhood meeting.

On reply choices, tap a word to hear it. Tap the blank space in the row to hear the full reply. Only **✓** submits your answer. After a correct reply, some lessons show **Another way to say it**. Open it to hear both versions and see when to use each one. See the [language review and sources](LANGUAGE-REVIEW.md).

Play an example, record your reply and listen back. **You judge the comparison yourself.** Recording requires a compatible browser, HTTPS or `localhost`, and microphone permission. You can also practise aloud without recording. Creoland keeps recordings in memory, excludes them from saves and never uploads or grades your speech.

Typed replies use local spelling rules. For example, `bon zour` can match `Bonzur`. The game checks the whole reply against listed answers. It can miss valid wording or accept words that sound alike. See [typed reply rules](src/language/README.md).

The only AI used for the voice examples runs offline before play. The game plays synthetic clips made with Meta’s MMS-TTS Morisyen model (CC BY-NC 4.0). Pronunciation can be wrong. The speech pack is for non-commercial use. See [speech generation and licence instructions](tools/speech/README.md).

## Save and resume

Progress saves automatically in this browser. Reopen the same address to resume your last profile. Use **Bag → Profiles** to create a separate island or select **Resume** beside a name.

A main quest step can include several turns. If you leave after a greeting, speak to the same person again to continue from the next unanswered turn.

Saves stay on this device in the current browser profile. Anyone using that profile can open them. They do not sync or travel with `Play.html`. Browsers can restrict saves for local files. Moving the file, changing the site address, clearing site data or ending a private session can make progress unavailable.
