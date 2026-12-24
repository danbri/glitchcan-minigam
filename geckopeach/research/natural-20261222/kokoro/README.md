# Kokoro as a teacher (started 2026-12-24, 20:10 UTC)

Branch `wip/geckospeach-kokoro`. Owner, 2026-12-24, word for word: "Seems like we have a lot to learn - if not distill - from Kokoro".
Reason: `../real/README.md`, section 6 (Kokoro-82M `am_michael` 10 of 10, our training speaker 9, our man 3 has 2; one listener, two clips each).
Target: the physical engine stays, in the browser, in real time. Kokoro is a teacher, not a part of the product.

## A. Rules and forecast (written before any sound, label or number of this work)

Known before: `../../prosody-20261216/` and the skill, "Prosody from a teacher". On the OLD engine (rules, no network) Kokoro's lengths cost 15 to 20 points of word errors, its pitch changed nothing in the machine score.
That engine had gestures made for its own lengths. Man 3 is another voice, so the question is open again.

**A1. Labels.** The lengths come from the inside of the model (whole steps of 25 ms), pitch and energy also (12.5 ms). They are exact as numbers of the model; that they are true in the SOUND is tested.
Test: 50 sentences of CMU ARCTIC (the sets T20 and V and ten more, by chance, seed 20261224). An aligner that learned from recordings of `bdl` and `rms` only finds the phone starts in Kokoro's sound.
The aligner's own error is measured in the same way on a real speaker that it did not learn from. **The map is accepted if** each of our phones has a symbol, and the median distance of the starts is 25 ms or less after one common shift, and not more than 10 ms over the aligner's own.
Forecast: common shift under 15 ms, median 10 to 15 ms, 10 % of the starts over 40 ms, most of them at stops and at vowel + R or L.

**A2. Clips.** Texts: `sentences.json`, six sentences and one paragraph, written before any sound. Four clips for each: a = Kokoro; b = man 3 with the rhythm of Kokoro; c = man 3 with its rhythm of today; d = Kokoro with our rhythm of today.
"Rhythm" here = lengths, pauses, pitch and level of the vowels. The register (middle pitch) and the length of the speech of c and d are set to those of a. One render, seed 0. No text is changed and no clip is made again for its sound; only for a technical fault, and then this file says so.
One loudness, one band, one limiter for all. Two recognisers read the words.
Forecast: a 0 words wrong; b 2 to 6 % (short consonants of 25 ms); c 0 to 2 %; d 0 to 2 %. For a listener [guess]: d stays near a, b stays near c, so the sound costs more than the rhythm.

What the owner's ear would mean, with the five answers of `../real/` (1 to 5):

| result | meaning |
|---|---|
| d near a, b near c | our sound is the limit: first work = B of the plan (sound) |
| d near c, b near a | our rhythm is the limit: first work = A (rhythm) |
| b and d both in the middle | both; A first, because it is cheap |
| b lower than c | man 3 cannot say this rhythm: the sound must be trained with such lengths before A is of use |

**A3. Differences.** The same 50 texts: Kokoro, `bdl`, `rms`, man 3. A difference is "large" if Kokoro lies outside the range from `bdl` to `rms` by more than the distance of these two, or if man 3 lies outside the range of the three others by more than that. A difference is not a cause.

**A4. Pilot.** Only if the licence has no clear prohibition. Texts with a free licence, no sentence of T20, V or of our listening texts. No sound is kept. At most 60 minutes, 2 processes, nice 10.
Held out: 5 % of the texts, by chance, before the training. Measure: error of the lengths (ln), pitch (semitones), vowel levels (dB) against Kokoro; guard: the same against `bdl` and `rms` on the 50 texts, each with one common shift taken away.
**The new network is useful if** its error against Kokoro on held-out texts is at least 20 % lower than that of our present rhythm in length AND pitch, **and the guard holds if** its error against `bdl` and `rms` is not more than 10 % higher than that of the present rhythm.
Forecast: length and pitch 30 to 45 % lower against Kokoro. Guard: `bdl` gets worse by 5 to 20 % (the present rhythm learned from him), `rms` stays equal or gets better.

**A5. Machine scores.** `ear` is not used as a proof: it does not agree with this listener. Nobody has listened to any clip of this work when this file is written.
