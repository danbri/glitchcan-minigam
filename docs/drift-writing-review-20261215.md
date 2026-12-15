# Drift City (Titan) writing review, 2026-12-15

A review of the words in Drift City and in its port to Lucid Goose, for LLM tropes, genre clichés and bad writing.
It uses the `nocliches-fink-authoring` skill (ban list, the interactive-fiction additions F1 to F7, the scoring
method, `scan.mjs`) and the Titan design brief in the `drift-city` skill. **This review changes no story or script
file.** Every rewrite below is a proposal for the owner. Lines with a recorded clip are marked "(rec)": a change to
them needs a new ElevenLabs take.

Live pages:
- The city: https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html
- Per Aspera: https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html?tale=peraspera
- The stories in the FINK player: https://danbri.github.io/glitchcan-minigam/inklet/finkapp/?story=/glitchcan-minigam/drift-city/foafos-entry.fink.js
- The earlier review (October 2026): https://github.com/danbri/glitchcan-minigam/blob/master/docs/nocliches-review-20261001.md

## 1. Summary

- 73 findings, 132 instances: 6 high, 28 medium, 39 low (table in section 3).
- The two stories did not change after the October 2026 review. None of its 36 faults was fixed. This review
  finds them again and adds faults that the October method did not count: errors of fact, Titan physics, point of
  view, logic and repetition across files.
- The city's own text in JavaScript (places, landmarks, the guide, the intro) was not reviewed before. It has the
  worst density: two template sentences fill 17 of the 54 places.
- The Lucid Goose port copied the text without change (byte-identical stories, the same guide lines, the same places,
  the same intro captions). Each fix must go to two to four files (section 6).
- The best writing is in the dialogue (Harriet, Dex, Pell, Wren) and in the posters. The worst is in short
  description lines with no person in them.

## 2. Scope and method

Files read in full, line by line:
- Stories: `drift-city/story/episodes.fink.js` (front door), `lamplighter.fink.js` (The Lamplighter's Last Round),
  `peraspera.fink.js` (Per Aspera); `drift-city/foafos-entry.fink.js`; `drift-city/novel/cellar-entry.fink.js`,
  `drift-city/novel/cellar.ink`. There are no other `.fink.js` files under `drift-city/story/`.
- Scripts (every string literal with three words or more, and every capital-letter sign, extracted with the acorn
  tokenizer; 321 strings): `drift-city/src/*.js`, plus the sign and poster word tables (`src/tables.js`,
  `src/scene.wgsl` `posterLine`, `src/morse.js`), the cast table (`src/heads.js`) and the radio names (`src/audio.js`).
- The port (199 strings): `lucidleangoose/src/worlds/titan*.js`, `titan-places.json`, `drift*.js`, `parkie*.js`,
  `src/engine/drift-*.js`, `story-*.js`, `titan-*.js`, `morse.js`, `src/fink-drift.js`, `src/drift-panel.js`, and
  `src/expedition/{tales,guide,titan,morse}.js` and `places.json` (diffed against the drift-city originals);
  `lucidleangoose/public/titan/story/*.fink.js` and `lucidleangoose/app/titan/story/*.fink.js` (compared with `cmp`:
  identical to `drift-city/story/`). `docs/titan-world-20261214.md` and the other Titan docs hold no in-world prose
  of their own.
- Out of scope, noted only: `lucidleangoose/story/one-earth.fink.js` (an Earth story); the Parkie lines in
  `lucidleangoose/src/worlds/parkie-mind.js` (they speak at the Canary Wharf cab rank, on Earth and Earth -1).
- Provenance: this checkout has a shallow history (one commit, 27893f62, for the story files), so the review cannot
  tell which story lines the owner wrote. Owner-written text that is known: the cellar choice labels "Take a minute
  to think" and "Watch from back of room" (`cellar.ink` header). Owner canon used by the text: the Hindenburg joke,
  the Asters, the Org's platitudes and sign-off culture, the clock trick.

### Scanner output (recorded)

`node .claude/skills/nocliches-fink-authoring/scan.mjs` on the story files:

```
drift-city/story/episodes.fink.js: 0 hits in 5 prose lines
drift-city/story/lamplighter.fink.js: 3 hits in 207 prose lines (1.4 per 100)
    146  1.1  ", then": ... She tuned it to one of their scales, then left in a hurry.
    325  1.1  ", then": ... Dozens of fliers circle, then drift down to the forest.
    455  1.1  ", then": Sato comes before dawn, then her colleagues, then the newsfeeds from the rings.
drift-city/story/peraspera.fink.js: 2 hits in 232 prose lines (0.9 per 100)
    181  2.5  dialogue-tag adverb: "If she's taken the Org's seat," Dex says quietly, ...
    195  1.1  ", then": ... forty steps down, then an airlock, then a low room full of smoke and brass.
drift-city/foafos-entry.fink.js: 0 hits in 12 prose lines
drift-city/novel/cellar-entry.fink.js: 0 hits in 5 prose lines
lucidleangoose/public/titan/story/peraspera.fink.js: the same 2 hits (the file is a copy)
```

The scanner reads only `.fink.js`. For the scripts, the same rules (`RULES` in `scan.mjs`) were applied to the
extracted strings: 6 hits in 321 drift-city strings and 3 in 199 Lucid Goose strings. All 9 are false hits: "the
edge of the dorms" (a real edge), "the scene" and "the controls" in help text (the 3D scene), "usual place" in a
menu row, "from Saturn's centre" (a distance), "landscape" (a real landscape square).

Agreed scanner hits: 1 (peraspera:181 "quietly"). The four 1.1 hits are routes or escalation, not choreography (the
October review rejected the same four). So the scanner found 1 of the 132 instances. A full read is necessary.

## 3. Counts

Categories: **T** LLM trope or construction (ban list Parts 1 and 2); **G** genre cliché; **P** Titan fact or
physics against the design brief; **W** bad writing (factual error, logic, repetition, inconsistency, point of view,
grammar); **C** choice label (F1).

| category | high | medium | low | findings | instances |
|---|---|---|---|---|---|
| LLM trope or construction | 3 | 11 | 21 | 35 | 50 |
| genre cliche | 0 | 5 | 3 | 8 | 12 |
| Titan fact or physics | 1 | 3 | 2 | 6 | 10 |
| bad writing (error, logic, repetition, point of view) | 2 | 9 | 11 | 22 | 58 |
| choice label | 0 | 0 | 2 | 2 | 2 |
| **total** | 6 | 28 | 39 | 73 | 132 |

Repeated patterns (counted across files):

| pattern | count | where |
|---|---|---|
| a description line with no person, then a small mood twist ("the tune goes on", "Mostly.", "Deep in the forest, lit.") | 9 | PA-4, X-1, SC-1, SC-10 |
| template place blurbs | 17 | SC-4 |
| "Nobody ..." as the closing beat of a sentence | 13 | X-2 |
| the Warmhouse lift explained | 6 | SC-12 |
| "glow" words in the Lamplighter | 9 | LL-2 |
| "a hundred years" in Per Aspera | 5 | PA-14 |
| Castellane's smile as his only expression | 4 | LL-1 |
| Earth habits outdoors (hat, scarves, flask, tea, incense, smoke from a vent) | 7 | LL-3, SC-5, SC-20 |
| your body where only Pip can be | 4 | LL-4 |
| the Hindenburg joke explained | 3 | SC-11 |
| the barkeep or neighbour who knows everything | 3 | PA-5, LL-9 |
| two names for one district | 4 | SC-13 |

There are no em dashes in any story file. A search of all text in scope for the stock words (tapestry, testament,
symphony, palpable, liminal, ozone, neon-soaked, rain-slick, grizzled, mysterious, whisper, thrum, "little did",
"echoes of", the held breath) found none. "flicker" occurs once, literally (heaters, peraspera:80), and "glint" once,
in help text ("Drag to look around. Clues glint.", tales.js:339): both acceptable. "hum" occurs 4 times (a drone,
the tubes, a radio scale): acceptable. The faults here are not stock words; they are constructions, repetition and
errors of fact, which a word list cannot find.

## 4. Scores

Method: the skill's five final tests, 1 to 5 (5 = no problem found); grade = mean, minus 0.5 for each full 5 faults
per 100 lines above 5, floored at 1; the deduction only for 40 prose lines or more. Fault counts include the October
faults that are still open (section 7) and exclude dialogue lines flagged but allowed (rule 3.8) and plain
navigation labels.

| file or group | lines | faults | per 100 | Spec | Interch | Conseq | Decor | Earned | grade | October 2026 |
|---|---|---|---|---|---|---|---|---|---|---|
| peraspera.fink.js | 232 | 42 | 18.1 | 4 | 3 | 5 | 3 | 3 | **2.6** | 4.0 |
| lamplighter.fink.js | 207 | 32 | 15.5 | 4 | 3 | 5 | 3 | 4 | **2.8** | 4.0 |
| episodes.fink.js | 5 | 1 | (short) | 4 | 3 | 4 | 4 | 4 | 3.8 | 4.4 |
| foafos-entry.fink.js (quotes only) | 12 | 3 | (short) | 4 | 3 | 4 | 3 | 4 | 3.6 | 3.8 |
| novel/cellar-entry.fink.js, cellar.ink (quotes, owner labels) | 11 | 3 | (short) | 4 | 4 | 4 | 3 | 4 | 3.8 | 4.0 |
| place blurbs (tales.js `buildPlaces`, `ROOMS`; copied to titan-places.json, expedition/places.json) | 54 | 33 | 61 | 2 | 2 | 3 | 2 | 3 | **1.0** | not reviewed |
| guide lines (guide.js; titan-guide.js) (rec) | 20 | 6 | (short) | 4 | 4 | 4 | 4 | 4 | 4.0 | not reviewed |
| landmark and long-press blurbs (pick.js) | 12 | 6 | (short) | 3 | 3 | 4 | 3 | 3 | 3.2 | not reviewed |
| intro captions (titan.js `INTRO_CAPS`) | 4 | 2 | (short) | 3 | 3 | 4 | 2 | 2 | 2.8 | not reviewed |
| signs, posters, Morse | about 40 words | 2 | (short) | 4 | 3 | 4 | 3 | 4 | 3.6 | not reviewed |
| Titan and Saturn site facts (titan.js, titan-sites.js) | 24 | 1 | (short) | 5 | 5 | 4 | 5 | 5 | 4.8 | not reviewed |
| menu, help and error text | about 100 | 0 | (short) | 5 | 5 | 4 | 5 | 5 | 4.8 | not reviewed |
| Lucid Goose additions | about 40 | 3 | (short) | 4 | 3 | 4 | 4 | 4 | 3.8 | not reviewed |

Why the story grades fell from 4.0 to 2.6 and 2.8 with no change to the text: the October review counted words and
constructions only (19 and 17 faults). This review also counts factual errors, Titan physics, point of view, logic
and cross-file repetition. On the October method alone the two stories would still grade about 4.0. Both grades say
the same thing: the dialogue is strong; the narration around it has open faults.

Place blurbs: without the 17 template lines there are still 17 faults in 37 lines (46 per 100). The single blurbs that
are not templates are often good (the dish, the lander, the wreck, the Hive).

## 5. The 10 worst and the 5 best

The 10 worst passages, worst first:

1. `drift-city/src/titan.js:860` "The Org still keeps the city breathing. Mostly." The owner's named shape, in the
   third line every visitor reads. (SC-1)
2. `drift-city/story/peraspera.fink.js:75` and `:442` "three words in silver: AD ASTRA PER ASPERA" / "They sing the
   three words". Four words, in the title phrase, twice. (PA-1)
3. `drift-city/src/tales.js:115` and `:172` the two template blurbs, 17 places, with "in the Chinatown". (SC-4)
4. `drift-city/src/tales.js:79` "the air is warm and thin": the Warmhouse air is denser than Earth's. (SC-3)
5. `drift-city/story/peraspera.fink.js:195`, `:200` "the tune goes on" / "The jam goes on under the street", copied to
   five more places. (PA-4, X-1)
6. `drift-city/story/lamplighter.fink.js:238` "The smile stays; the eyes change." Castellane's fourth smile. (LL-1)
7. `drift-city/story/peraspera.fink.js:215` "The same cone, the same string, and nine decibels more bass. That is
   physics." The physics is wrong and the tag is smug. (PA-6)
8. `drift-city/src/pick.js:17` "One of the few places in the city where fire may burn." Against the owner's flame
   rule. (SC-9)
9. `drift-city/story/lamplighter.fink.js:345` "At its foot sits Wren in three scarves." Earth habit outdoors, one of
   seven. (LL-3)
10. `drift-city/src/tales.js:100` "noodles, cold-weather gear, spare parts, rumours." Genre stock with a twist at
    the end, on both night markets. (SC-6)

The 5 best passages (keep these; they are the model for the rest):

1. `drift-city/story/peraspera.fink.js:379` "Fenn? Gate 3, crying into a voucher, if she's anything like her
   grandmother." ... "The Org sells them because it thinks we're all dead and it's tidying up." (rec)
2. `drift-city/story/peraspera.fink.js:267-268` and `:442` Form 11-C: "He has a form for it." / "Cancellation of
   passage, voluntary. It needs to be signed off." / "and Pell signs it off, because a form must be signed off."
3. `drift-city/story/lamplighter.fink.js:226` "Somebody in Lumen means to take the emigration posters at their
   word." and `:309` "She means it kindly, which is worse."
4. `drift-city/story/peraspera.fink.js:165-166` "You don't fill a star system with two-point-one." / "The oxygen?
   People like a story." He doesn't say no. (rec)
5. The work posters, `drift-city/src/scene.wgsl:4074` (and `lucidleangoose/src/worlds/titan-city.js:638`): WORK
   FROM BED / SIGN OFF / ORG APPROVED; EXO HIRE / HEAVY LIFT / LEGAL JOBS. Specific, funny, and they carry the
   world's economy with no exposition.

Also good: `peraspera:469` "You finish the set in helmets, sitting on the grass, over the suit radios. It is the
worst-sounding gig of your life, and nobody leaves."; `lamplighter:432` "goes back to committee to die ... she's up a
tree."; `tales.js:128` "A dish in the hills, listening for Earth."; the tuning choices `lamplighter:156-158`.
The October review marked `lamplighter:374` "Wren cries and pretends not to." as a fault (1.11). This review
disagrees: the line is short, specific to Wren, and earned by the scene. Keep it.

## 6. Findings

| id | where | text | cat | sev | n | why | suggested rewrite (a proposal) |
|---|---|---|---|---|---|---|---|
| PA-1 | drift-city/story/peraspera.fink.js:75, :442 | someone has sprayed three words in silver: AD ASTRA PER ASPERA ... They sing the three words over the top of it | W | high | 2 | AD ASTRA PER ASPERA is four words. The error is in the title phrase of the story, twice. | "someone has sprayed four words in silver: AD ASTRA PER ASPERA." and "They sing AD ASTRA PER ASPERA over the top of it". |
| PA-2 | drift-city/story/peraspera.fink.js:71-75 | Five paragraphs (197 words) before the first choice: the bass, the gig, no work, the Hindenburg joke, the posters. | W | medium | 1 | F2: a beat is short. At phone size the reader scrolls past a full screen of exposition before they can act. Paragraphs 73 and 74 explain the culture brief in narration. | Keep 71 (first sentence), 72 and 75. Move "There is no work to go to ..." to the think knot. Keep the airship as an image only: "Overhead, the Hindenburg 1632 drifts toward the pads with its running lights on." |
| PA-4 | drift-city/story/peraspera.fink.js:195, :200 | The late jam never stops; players come and go and the tune goes on. / The Lantern Cellar. The jam goes on under the street. | T | high | 2 | The owner named this exact shape as generated filler ("The tune goes on.", drift-city skill, "Words on screen"). The two lines are also copied into guide.js:26, novel/cellar.ink:16 and :21, foafos-entry.fink.js:57 and novel/cellar-entry.fink.js:73 (counted under X-1). | PROPOSAL for the owner: "The late jam has no last number: players swap in between tunes." and for the return visit "The Lantern Cellar. Oskar is still on the kit." Or the owner's own words. |
| PA-5 | drift-city/story/peraspera.fink.js:100, :125 | Mags at the Cold Tap hears everything said in this street. / Mags says, and wipes the bar. | G | medium | 2 (rec) | The barkeep who knows everything and wipes the bar. The Lamplighter has the same device (LL-9: "Auntie Bo sees everything on this street"). Mags also speaks stage Scots ("didnae", "weans"). | "Mags at the Cold Tap was on shift at noon." and "Mags says, and scrapes frost off the inside of the airlock glass." |
| PA-6 | drift-city/story/peraspera.fink.js:215 | Thick air moves easily. The same cone, the same string, and nine decibels more bass. That is physics. | P | medium | 1 (rec) | The 9 dB figure is for a loudspeaker cone (skill, "Sound and lift in two airs"). A string does not radiate; the string pitch does not change. "That is physics." is a smug tag. | "Out in Titan air a speaker cone pushes heavier air: nine decibels more bass for the same throw. Your strings don't care. The body does." |
| PA-7 | drift-city/story/peraspera.fink.js:175 | It can't tell an Earth year from a Saturn year from a Titan day, so it thinks the founders are ancient history and keeps them dignified. | T | medium | 1 (rec) | Dialogue as a lecture: Dex explains the whole mechanism. This line is also the canon source (the skill quotes it), so trim, do not cut. | "They weren't. It's the clock. It thinks the founders are ancient history, so it keeps them polite. Set its clock back and they talk straight." |
| PA-8 | drift-city/story/peraspera.fink.js:350 | The booth's lights are the wrong colour, the colour of a hundred years ago. | T | medium | 1 | Decoration with no content: what colour is "a hundred years ago"? | "The booth's lights have gone amber. The Org's clock is set back, and an Elder is on the screen, looking straight at you." |
| PA-9 | drift-city/story/peraspera.fink.js:451 | slow as a heartbeat, coming out of the sky. One by one, lamps go up on the roofs. | T | medium | 2 | Stock simile and stock sequence phrase at the best ending. | "... the bass line and the deep horn, at sixty to the minute, coming out of the sky. Lamps go up on the roofs, first the Asters', then others." |
| PA-10 | drift-city/story/peraspera.fink.js:469 | The bubble comes down slowly, the way warm things do on Titan | T | medium | 1 | Sounds wise, says nothing, and the reason is wrong: it falls slowly because the air is dense and gravity is a seventh of Earth's, not because it is warm. | "The bubble comes down slowly in the thick air, and settles on its own tethers at the edge of the city." |
| PA-11 | drift-city/story/peraspera.fink.js:477 | You leave a chair on the stand, and a reed on the chair. | W | medium | 1 | Logic: you have the reed only if you found it and did not give it to Nuala. In other paths there is no reed to leave. | "You leave a chair on the stand{reed:, and her reed on the chair}." |
| PA-12 | drift-city/story/peraspera.fink.js:304, :310, :316 | A long breath. / She holds the patch for a long time. / Nuala shuts her eyes. | T | medium | 3 (rec) | Three beat placeholders (2.4, 2.1) in three clue scenes in a row. Each clue gets the same pause. | Let the lines carry it: cut "A long breath." Keep one of the other two. |
| PA-13 | drift-city/story/peraspera.fink.js:195, drift-city/src/tales.js:17 | a low room full of smoke and brass / a brick vault full of paper lanterns and smoke | G | medium | 2 | The smoky jazz cellar is genre stock. Smoke also means something burns, and burning is the city's oxygen-licence issue: the text gives it no weight. | "a low room full of brass and steam from the urns" (or name what makes the haze, if the owner wants it). |
| PA-14 | drift-city/story/peraspera.fink.js:81, :174, :350, :365, :468 | "a hundred years" five times; "The Org still thinks it is a hundred years ago" twice (:81, :468). | W | medium | 5 (rec) | Repetition. The skill canon leaves the length muddled ("leave it confused"), but the text always says the same round number. | Keep it at :174 and :365. At :81 and :468 say "The Org's clock is still set back." |
| PA-15 | drift-city/story/peraspera.fink.js:71, :450 | louder than it ever did at home / lower than any horn at home | W | low | 2 | Point of view: the narrator lives on Titan. "home" for Earth is the Org's word (GO HOME). If the narrator uses it, it should be a choice. | "than it ever did on Earth" or keep "at home" and make one line show the narrator's view of it. |
| PA-16 | drift-city/story/peraspera.fink.js:283 | Twenty years in a suit ... My sister has a garden. | W | low | 1 (rec) | Fact question for the owner: did Nuala come from Earth 20 years ago? Harriet knew her grandmother (:379), and the backstory has Earth silent "long ago". | Owner decision. If she is Titan-born: "Forty years in a suit." |
| PA-17 | drift-city/story/peraspera.fink.js:181 | Dex says quietly | T | low | 1 (rec) | 2.5 dialogue-tag adverb. The scanner found it. | "Dex says." |
| PA-18 | drift-city/story/peraspera.fink.js:327 | "Thank you," she says, and she means it. | T | low | 1 (rec) | Telling. The Lamplighter has "She means it kindly, which is worse." (lamplighter:309, one of the best lines), which earns it. | "Thank you," she says. "Play the set. Play it well." |
| PA-19 | drift-city/story/peraspera.fink.js:367 | "Oh, thank God," says Elder Harriet. | T | low | 1 (rec) | 2.30 religious exclamation. Allowed in dialogue (3.8): Harriet would say it. The scanner missed it (its pattern is "oh god"). | Keep (owner decision). |
| PA-20 | drift-city/story/peraspera.fink.js:116, drift-city/story/lamplighter.fink.js:112 | That is someone else's night. Yours will wait here. | T | low | 2 | Poster aphorism (1.24), the same in both stories. | "That is someone else's story. Yours is still on Ferry Street." (and "... at your stall.") |
| PA-21 | drift-city/story/peraspera.fink.js:164 | Earth's the past. We're not going back. We're going out: the long ships, the next moon, the next star. The hard way. | T | low | 1 (rec) | 1.4 and a triplet. It is a creed, said by a man who likes creeds: allowed in dialogue. Flag only. | Keep. |
| PA-23 | drift-city/story/peraspera.fink.js:436 | The first set goes like a first night. | T | low | 1 (rec) | Vague simile. | "The first set goes like the night on the patch: the heater trips twice and nobody cares." |
| PA-24 | drift-city/story/peraspera.fink.js:459 | Nuala plays like she is saying goodbye to everyone in the room one at a time, and she is. | T | low | 1 | A telling twist. | "Nuala plays one number for each table she knows." |
| PA-25 | drift-city/story/peraspera.fink.js:365 | TENPO PINI, time past. | W | low | 1 | The gloss gives away the Asters' words, which the skill keeps as a puzzle. It does not name the language, so it does not break the rule. | Owner decision: cut ", time past" or keep. |
| PA-26 | drift-city/story/peraspera.fink.js:424 | Warm air. Grass. Beer. | T | low | 1 | 1.5 three fragments. Here they work (helmet off, senses back), so this is a flag only. | Keep. |
| PA-27 | drift-city/story/peraspera.fink.js:158, :169, :177, :183, :209, :218, :227, :256, :355, :396 | [Back to Ferry Street] (10 times) | C | low | 1 | F1: navigation labels. Acceptable; the other labels are good actions ("Tell her to go, if she wants to"). | Keep. Optional: "[Go back out into the snow]" on one of them. |
| LL-1 | drift-city/story/lamplighter.fink.js:224, :238, :402, :447 | Castellane, smiling. / The smile stays; the eyes change. / Castellane's smile holds, just. / takes it with a warm smile | T | medium | 3 | 2.1 tell and accumulation: the only thing Castellane's face does is smile, four times. "The smile stays; the eyes change" is the "smile that did not reach the eyes" cliché. | :238 "Castellane folds the manifest into his glove." :402 "Castellane starts on the savings again, faster." |
| LL-2 | drift-city/story/lamplighter.fink.js:119, :367, :374 | glowing like a coal / The eggs glow brighter. Decide now. / A small, damp, glowing thing | T | medium | 3 | Nine glow words in one file (bundle, scale x2, wing-edges, wings, lamp-heart, eggs, hatchling). "like a coal" is an Earth fire image in a city with no free oxygen. | :119 "with a bundle under her coat, warm enough to melt the snow on it". :367 "One egg rocks. Decide now." |
| LL-3 | drift-city/story/lamplighter.fink.js:221, :296, :345, :440 | in a good hat / a flask that isn't tea / Wren in three scarves / Every evening you bring her ginger tea (in the forest) | P | medium | 4 | Outdoors at -179 °C everyone wears a pressure suit and a bubble helmet (design brief). Hats, scarves, flasks and tea outdoors are Earth habits. | "in a good suit with a gold helmet ring" / "with a drinks tube that isn't tea" / "Wren, her suit patched at both knees" / "you send Pip with ginger tea in a heated flask for her lock". |
| LL-4 | drift-city/story/lamplighter.fink.js:234, :256, :389, :417 | Walking away, you wonder / [Climb down to your stall] / Obi catches your eye and gives you the floor / You hold up the oil can | W | medium | 4 | Point of view: you "can't leave the stall" (:75); Pip is your eye and voice. These lines put your body on the roof, the street and the Assembly floor. | "As Pip flies off, you wonder" / "[Bring Pip back to the stall]" / "Obi looks into Pip's lens and gives you the floor" / "Pip holds up the oil can". |
| LL-5 | drift-city/story/lamplighter.fink.js:72-75 | Four paragraphs before the first choice; it opens on weather (Dusk. Methane snow hisses ...). | W | low | 1 | F2 and 1.13. Tighter than Per Aspera's opening, and a person acts in the second sentence. | Keep; optional: move the poster line (:73) to the think knot. |
| LL-6 | drift-city/story/lamplighter.fink.js:407 | Nobody moves. | T | low | 1 | 1.17 stillness stock. | "Sato's recording fills the dome: ... small new voices answering. Somebody stops the recording and plays it again." |
| LL-7 | drift-city/story/lamplighter.fink.js:94 | What would Wren do? Look around properly. | T | low | 1 | Rhetorical question in narration. | "You pour a cup. Wren would look around properly." |
| LL-8 | drift-city/story/lamplighter.fink.js:120 | She lowers her voice. | T | low | 1 | 2.5 voice descriptor, over a suit radio (# voice: bo). | "She leans closer to Pip." |
| LL-9 | drift-city/story/lamplighter.fink.js:96 | Auntie Bo sees everything on this street. | G | low | 1 | The neighbour who knows everything (see PA-5). | "Auntie Bo's stall faces the pagoda road." |
| LL-10 | drift-city/story/lamplighter.fink.js:161 | Listen to the scale, not your hopes. | T | low | 1 | 1.24 poster aphorism. | "Listen to the scale, not the dial." |
| LL-11 | drift-city/story/lamplighter.fink.js:189 | Clerk Obi gathers papers at the rostrum, exhausted. | T | low | 1 | Telling adjective. | "Clerk Obi gathers papers at the rostrum, three cups of cold tea beside him." |
| LL-12 | drift-city/story/lamplighter.fink.js:359 | That's what I'm worth to him, and them. | W | low | 1 | "them" has no clear referent. | "That's what I'm worth to Lumen." |
| LL-13 | drift-city/story/lamplighter.fink.js:363 | Or the solar system falls in love with them. People surprise you. | T | low | 1 | 1.24 aphorism; fine as Wren's voice, weak as her last word. | Keep or cut "People surprise you." |
| LL-14 | drift-city/story/lamplighter.fink.js:440 | every spring the fliers nest by it | P | low | 1 | A Titan season is about seven Earth years; the calendar is "muddled folklore" (owner), so this is a question, not a fault. | Owner decision; "every nesting" avoids the issue. |
| LL-15 | drift-city/story/lamplighter.fink.js:73 | A NEW LIFE IN THE MOTHER OF ALL COLONIES. DREAMING OF THAT GOOD OLD LIFE? / the notices about heat and breath | G | low | 1 | The first poster is a Blade Runner pastiche ("A new life awaits you in the off-world colonies"). If it is a deliberate homage, keep. "notices about heat and breath" is clumsy. | "the Org's heat and air notices". |
| LL-16 | drift-city/story/lamplighter.fink.js:200 | The grid is two hundred years old | W | low | 1 | Per Aspera says the Org thinks a hundred years passed when fewer did; the intro says year 212. Three counts. Muddle is canon, but this one is narration-adjacent (Obi). Flag only. | Keep, or "older than anyone's grandmother". |
| LL-17 | drift-city/story/lamplighter.fink.js:142, :151, :178, :197, :203, :210, :235, :241, :273, :305, :310, :317 | [Back to your stall] (12 times) | C | low | 1 | F1: navigation labels. Acceptable. The tuning labels (:156-158) are the best choice labels in the city: they describe sounds. | Keep. |
| EP-1 | drift-city/story/episodes.fink.js:9 (and drift-city/foafos-entry.fink.js:36) | one city under an orange sky, many nights, many people. Each story has its own narrator and its own night; only the city is shared. | T | low | 2 | Rhythm filler ("many nights, many people") and narration about story mechanics (1.12). Acceptable on a menu. | "Drift city, on Titan. Two stories, one night, one city." |
| NV-1 | drift-city/novel/cellar.ink:27 | [Watch from back of room] | W | low | 1 | Owner-written label (2026-09-28): it stands as the owner's voice. Missing articles. | Owner decision: "[Watch from the back of the room]". |
| SC-1 | drift-city/src/titan.js:860 (lucidleangoose/src/expedition/titan.js:887) | The Org still keeps the city breathing. Mostly. | T | high | 1 | The owner's named shape: "a short polished line with a small twist of mood that says nothing specific". It is the third line every visitor reads. | Leave the slot empty, or a fact: "The Org runs the city's heat and air." |
| SC-2 | drift-city/src/titan.js:859 | Titan. Year 212 of the settlement. | W | medium | 1 | Owner, 2026-12-14: the Titan year stays confused, and engine code must not pick one. This caption picks 212 with no doubt. | "Titan. Year 212 of the settlement, by the Org's count." |
| SC-3 | drift-city/src/tales.js:79 (titan-places.json, warmhouse) | Inside the bubble the air is warm and thin | P | high | 1 | Wrong: the Warmhouse air is at 1.47 bar, 1.75 kg/m3, denser than Earth air (skill, "Sound and lift in two airs"). | "Inside the bubble the air is warm, and a little thicker than Earth's" |
| SC-4 | drift-city/src/tales.js:115, :172 (titan-places.json: 17 places) | A street corner in the X: tube traffic humming past, windows stacked up into the haze. / A corner on X: steam from a vent, the tubes' glass humming with traffic. | W | high | 17 | Two template sentences fill 17 of the 54 places. A reader who opens Places sees the same line nine times. Also "in the Chinatown" (street_3) is ungrammatical. | Leave these blurbs empty (owner rule: no invented captions), or one owner-chosen fact per district. Fix the article: "in Chinatown". |
| SC-5 | drift-city/src/tales.js:89, :102 | incense and methane frost on the eaves | P | medium | 2 | Incense cannot burn in oxygen-free air, and nobody smells through a helmet. | "methane frost on the eaves, and the one real flame behind the doors". |
| SC-6 | drift-city/src/tales.js:100 | noodles, cold-weather gear, spare parts, rumours. | T | medium | 2 | A list that ends on an abstract twist: genre stock. | "noodles, suit seals, heater coils, second-hand headsets." |
| SC-7 | drift-city/src/tales.js:52 | a place to wait, to argue, to be seen. | T | medium | 1 | Triplet with brochure rhythm (1.5, 2.36). | "The broad stone steps below the arcade, where people wait for the doors to open." |
| SC-8 | drift-city/src/guide.js:13 (titan-guide.js:13) | Most people in there seldom go out. They live, work and play under headsets. | T | medium | 1 (rec) | "live, work and play" is estate-agent copy; "Most ... seldom" is clumsy. The guide's own rule: "no adjectives for effect". | "Most of the people in there seldom go out: they work, eat and sleep under headsets." |
| SC-9 | drift-city/src/pick.js:17 | One of the few places in the city where fire may burn. | W | medium | 1 | Owner rule: never say flames are banned or dangerous; the rule is about oxygen. "may burn" says fire is restricted. | Use the guide's wording: "Its lamps burn real flames, on oxygen from a store no licence covers." |
| SC-10 | drift-city/src/pick.js:19 | Deep in the forest, lit. | T | medium | 1 | The short polished fragment that says nothing. | "Wren's treehouse, with a lamp on a pole beside it." (or empty) |
| SC-11 | drift-city/src/pick.js:46, drift-city/src/guide.js:18, drift-city/story/peraspera.fink.js:73-74 | The first settlers named every airship Hindenburg ... | W | medium | 3 (rec) | The joke is explained three times. The October 2026 review listed peraspera:74 as a strength, and the line is good; the fault is the triple telling, and the story adds the theme ("They laughed at everything, the first settlers ... nobody laughs at it now"). | Keep it in the long-press panel (pick.js) and the guide. In the story keep only the image: "Overhead, the Hindenburg 1632 drifts toward the pads with its running lights on." |
| SC-12 | drift-city/src/pick.js:56, drift-city/src/guide.js:16, drift-city/src/tales.js:82, drift-city/story/peraspera.fink.js:387, :404, :468 | It floats because warm air is lighter than the cold, dense air ... | W | medium | 6 (rec) | The Warmhouse lift is explained six times. In the story, Harriet (:387) and the ending (:468) need it; :404 does not. | Cut the second sentence of :404 and of tales.js:82. |
| SC-13 | drift-city/src/main.js:1131 vs drift-city/src/tales.js:4; drift-city/src/guide.js:11 | Financial core / financial district / Lumen; Neon strip / neon quarter; Industrial works / industrial belt; Crystal gardens / crystal quarter | W | medium | 4 | Two lists of district names, both shown to players (pick.js uses ZONE_NAMES, places use DISTRICTS). "Lumen" is a district in the guide and pick.js and a company in the Lamplighter. | One list. If Lumen is a company town, say so once: "Lumen, the company's district". |
| SC-14 | drift-city/src/tables.js:3-6 (scene.wgsl signs), lucidleangoose/src/worlds/titan-city.js:629 | BAR HOTEL RAMEN SUSHI NEON DINER ARCADE TAXI 24H | G | medium | 1 | Stock cyberpunk neon. A sign that says NEON, and TAXI in a city where traffic runs in sealed tubes. The city's own posters (WORK FROM BED, EXO HIRE, LUCKY TOKES) are specific and much better. | Replace NEON and TAXI with city words: TUBE, HEAT, SUITS, SEALS, EXO. |
| SC-15 | drift-city/src/tales.js:4, :89, :100, drift-city/story/lamplighter.fink.js:72, drift-city/story/peraspera.fink.js:125, :133 | Chinatown, Auntie Bo, pagodas, RAMEN, SUSHI; Mags's Scots ("didnae", "weans") | G | medium | 1 | Owner fact (2026-09-28): every Earth ethnicity has blurred, people are hard to place. The text keeps 2026 ethnic districts and accents. This is a question for the owner, not a verdict. | Owner decision. Possible: keep the names as old place names nobody connects to a people any more, and say so once. |
| SC-16 | drift-city/src/tales.js:51 | Light falls through the ribs in long amber bars. | T | low | 1 | 2.27 cinematic wallpaper. | "Daylight comes through the dome's ribs." |
| SC-17 | drift-city/src/tales.js:106 | under the long light of Saturn | T | low | 1 | Decoration; Saturn's light at the surface is weak, through haze. | "with Saturn low in the south-west" |
| SC-18 | drift-city/src/tales.js:149 | A methane river slides past, silent and dark, between low banks. | T | low | 1 | Stock pair. | "A methane river between low banks, too cold to steam." |
| SC-19 | drift-city/src/tales.js:126, drift-city/src/guide.js:29 | older than the city, nobody agrees whose | G | low | 2 (rec) | Ancient-mystery stones: genre stock. The Lamplighter gives them a use (warm stones, fliers); the blurb could too. | "Standing stones on a rise, warm in the snow; the fliers gather here." |
| SC-20 | drift-city/src/tales.js:128 | A cabin high on the slopes, smoke from its heat vent. | P | low | 1 | Smoke means burning; a heat vent gives vapour or ice fog. | "a plume of ice fog from its heat vent". |
| SC-21 | drift-city/src/pick.js:12 | The cattle-class pod block, patched and hulking | T | low | 1 | "hulking" is a stock size word. | "The cattle-class pod block, 240 m of patched capsules" |
| SC-22 | drift-city/src/tales.js:7 (street names) | Tholin Street twice (crystal quarter, dorms); Ferry Row, Ferry Lane and Ferry Street in three districts; Methane Row, Ethane, Cryo, Saturnlight | W | low | 2 | The generator repeats names and makes near-copies of the story's Ferry Street. Chemistry names read as placeholders. | Keep "Ferry" for Ferry Street only; deduplicate. |
| SC-23 | drift-city/src/heads.js:16, lucidleangoose/src/fink-drift.js:17 | Clerk Pell · gate three | W | low | 1 | The story says "gate 3" everywhere. | "gate 3" |
| SC-24 | drift-city/src/titan.js:119-120 | In this story it has been made to glow. / It glows here too. | W | low | 1 | "this story" in a fact panel. The other 23 site descriptions are exact and good. | "In Drift city's sky it glows." |
| SC-25 | drift-city/src/guide.js:11 | Most of the city's money is managed here. | T | low | 1 (rec) | Flat filler line. | "Lumen's offices are here, and the Org's sign-off desks." |
| SC-26 | drift-city/src/scene.wgsl:4057, :4082 | the cult's graffiti | W | low | 1 | A code comment (not seen by players) calls the Asters a cult; the owner asked for them "straight, without mockery". Notes must be literal. | "the Asters' graffiti" |
| LG-1 | lucidleangoose/src/worlds/titan.js:176-185 | Haven · Procedural settlement · 4 districts / Voyager · Survey craft · glTF | G | medium | 2 | Added by the port. Stock placeholder names for a colony and a ship, a second city name next to Drift City, and file-format words in a label. | "Drift City" and the ship's real name, or no label. |
| X-1 | guide.js:26, novel/cellar.ink:16, :21, foafos-entry.fink.js:57, novel/cellar-entry.fink.js:73 | copies of "the tune goes on" and "The jam goes on under the street" | T | high | 5 (rec) | The quote rule made the copies exact, so one fix must go to all of them (and guide line 16 has a recorded clip). | Change PA-4 first; then the copies follow. |
| X-2 | 13 lines, for example drift-city/story/peraspera.fink.js:459, :469, :477, drift-city/story/lamplighter.fink.js:200, :238, :297 | Nobody asks her to stay. / and nobody leaves. / nobody on the roofs knows ... / Nobody argues in person any more. | T | low | 1 | "Nobody ..." is the closing beat of 13 sentences in the stories and the guide. Each one alone is good; together they are a tic. | Keep the best four (:469, :422 "Nobody asked the fliers", :200, guide.js:15). Rewrite the rest. |

## 7. Still open from the October 2026 review

These October faults are not in the table above (or are there under another id) and are still in the text, unchanged.
Detail: https://github.com/danbri/glitchcan-minigam/blob/master/docs/nocliches-review-20261001/01-peraspera.md and
https://github.com/danbri/glitchcan-minigam/blob/master/docs/nocliches-review-20261001/02-lamplighter.md

- Per Aspera: :77 weather-only shuffle line ("Ferry Street, the snow still falling."); :173 "Dex leans on the bar." (rec);
  :198 "as always"; :240 "The lamps wait along the parapet."; :322 "Nuala laughs for the first time tonight." (rec; not
  true if the setlist was shown first, :297); :407 "The car waits."
- Lamplighter: :240 "'We'll see,' you say."; :329 "knitting you'd know anywhere"; :346 "Took you long enough.";
  :412 "Heads turn to you."

## 8. The port to Lucid Goose: copied, changed, added

| text | drift-city source | Lucid Goose copy | port |
|---|---|---|---|
| the three stories | `drift-city/story/*.fink.js` | `lucidleangoose/public/titan/story/` (and the build output `app/titan/story/`) | copied, byte-identical (`cmp`) |
| guide lines (20) | `drift-city/src/guide.js:10-29` | `lucidleangoose/src/worlds/titan-guide.js:10-29`, `src/expedition/guide.js` | copied, word for word; the full tour's four bars wait for the rooms |
| place names and blurbs (54) | `drift-city/src/tales.js` `buildPlaces`, `ROOMS` | `lucidleangoose/src/worlds/titan-places.json`, `src/expedition/places.json` | copied (baked by the same code) |
| intro captions | `drift-city/src/titan.js:859-860` | `lucidleangoose/src/expedition/titan.js:886-887` | copied |
| Morse messages | `drift-city/src/morse.js:12` | `lucidleangoose/src/engine/morse.js:14`, `src/expedition/morse.js` | copied |
| posters | `drift-city/src/scene.wgsl` `posterLine` | `lucidleangoose/src/worlds/titan-city.js:631-640` | 6 of the poster sets copied; the Asters' katakana boards and the STARS ARE CALLING graffiti are not ported |
| neon sign words | `drift-city/src/tables.js` | `lucidleangoose/src/worlds/titan-city.js:629` | shortened to 16 words (TAXI dropped; NEON kept) |
| cast labels | `drift-city/src/heads.js:11-20` | `lucidleangoose/src/fink-drift.js:12-21` | copied as "Name · place" ("gate three" kept) |
| error messages | `drift-city/src/tales.js` | `lucidleangoose/src/expedition/tales.js` | changed (the only wording change found) |
| "Haven", "Voyager" map pins | none | `lucidleangoose/src/worlds/titan.js:176-185` | added (LG-1) |
| `describe_view` sentence and tool descriptions | `drift-city/src/worldtools.js` (similar) | `lucidleangoose/src/worlds/titan-city.js:2054-2234` | added; literal and correct |

So a fix to a story line goes to `drift-city/story/` and then to `lucidleangoose/public/titan/story/`; a fix to a
guide line goes to two JS files and needs a new clip in `drift-city/audio/computer/`; a fix to a place blurb goes to
`tales.js` and the two baked JSON files (rebake, do not hand-edit). Do not commit `lucidleangoose/app/`.

## 9. The three changes that would most improve the writing

1. **A Titan facts pass, then empty what is only filler.** Fix the errors a reader can see: "three words" (PA-1),
   "warm and thin" (SC-3), Oskar's string (PA-6), the seven Earth habits outdoors (LL-3, SC-5, SC-20), Pip's point of
   view (LL-4), the reed (PA-11), "fire may burn" (SC-9). Then follow the owner's rule ("leave the space empty") for
   the 17 template blurbs (SC-4) and the "Mostly." caption (SC-1): an empty blurb is better than the same line nine
   times. About 30 edits, most of them one phrase.
2. **Tell each fact once.** The Warmhouse lift (6 tellings), the Hindenburg joke (3), "a hundred years" (5), the
   knows-everything barkeep (3). Keep each in the one place where it does work (the guide and the long-press panel
   for facts; Harriet for the lift as a threat), and cut it from the story narration. This also shortens Per Aspera's
   opening from five paragraphs to three (PA-2), which matters most at phone size.
3. **Break the tics and give the narration the dialogue's specificity.** "X goes on" (PA-4, 7 lines with copies),
   "Nobody ..." closers (13), Castellane's smile (4), glow (9), the gate-scene pauses (3). The dialogue already shows
   how: Harriet, Dex, Pell and Wren say one exact thing each. Narration should name one exact thing too (a form
   number, a red D, a price), not a mood.

## 10. Questions for the owner (not faults)

- **Day length.** Both stories run dusk, night and dawn in one night, and the Lamplighter says "every evening" and
  "every spring". A Titan solar day is about 16 Earth days, a season about 7 Earth years. If the city keeps an Org
  clock day, one line could say so; if not, leave it as muddle, like the year.
- **Year 212.** The intro picks a year (SC-2); Lamplighter says the grid is 200 years old; the Org thinks a hundred
  years passed. The owner chose "leave it confused". Should the intro say "by the Org's count"?
- **Ethnic districts and accents** (SC-15): Chinatown, Auntie Bo, pagodas, ramen and sushi signs, Mags's Scots,
  against "every Earth ethnicity has blurred". Old names kept by habit, or a change?
- **Nuala's origin** (PA-16): from Earth twenty years ago, or Titan-born?
- **Lumen**: a company, a district, or both (SC-13)?
- **Homage**: the off-world-colonies poster, the corporate pyramid and the hillside letters read as Blade Runner and
  Hollywood. Deliberate? If so, keep, and the review does not count them.
- **TENPO PINI, time past** (PA-25): keep the gloss, or keep the Asters' words a puzzle?

## Files

- This report: `docs/drift-writing-review-20261215.md`.
- The scanner gap found here is recorded in the skill:
  `.claude/skills/nocliches-fink-authoring/SKILL.md`, "Patterns the scanner misses (December 2026)".
