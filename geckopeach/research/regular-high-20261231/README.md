# Is the sound over 1 kHz too regular? (started 31 December 2026, 07:12 UTC)

Branch `wip/geckospeach-regular` = `wip/geckospeach-best-check` + `origin/master` (07:10 UTC, people-live-19 with questions that go up). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 4 were written and pushed before any number of this work.

## 1. Question
The check of the best parts found (M there): in windows of 4 periods the harmonics of our man (`manboth`) stand 5.7 dB over the space between them at 1 to 2.5 kHz and 2.6 dB at 2.5 to 5 kHz (Kokoro am_michael 3.2 and 1.2). Our woman (`womanclear`): 18.6 and 11.4 dB (af_heart 11.9 and 6.4). A more regular sound can be a hard, electronic sound.
**First question: are our voices outside the range of real readers, or only other than Kokoro?** Only if they are outside, I look for the cause and make a repair.

## 2. Known before (R, the skill and older records)
- Older engine: more regular than readers over 2 kHz. White jitter and plain noise as a repair lost points in UTMOS22, and noise costs words behind a telephone.
- Kokoro is less regular than two real men under 1 kHz. In loud vowels two real women (slt, clb) were more regular than af_heart. So Kokoro alone is not the goal.
- A person's voice becomes irregular when it is weak. A mean over a sentence hides this.
- `manboth` and `womanclear` speak with `folds: 'none'`: each period follows a smooth pitch line, with no change by chance (R, code). The changes of pulse form that the correction network knows are the only small movement.

## 3. The measure and its tests
**Measure** (`scripts/depth.py`): the same as `life.py` / `faults48.py` (windows of 4 periods, times from the pitch of Praat, power at the harmonics against the power in the middle between them). New: a value for each window with its pitch, its change of pitch, its loudness against the loud part of the same reader, and the noise of the quiet parts of the recording.
Bands: 0.1 to 1, 1 to 2.5, 2.5 to 5 kHz (as before). All at 16 kHz.

**Fair comparison:**
1. *Pitch:* a line through all windows of the readers of one sex, with an own height for each reader: depth = own height + a x log2(pitch) + b x |change of pitch| + c x loudness. Then each voice at the pitch of our voice, with the same change of pitch and loudness.
2. *The room and the microphone make a recording less regular; that is not the person.* So: (a) take the noise of the quiet parts away; (b) put the noise of each recording on our voice, at the same distance to the voice; (c) a small room by calculation on our voice (0.2 and 0.3 s), to see how large such an effect can be.
3. *Text:* the ten ARCTIC readers, our voices and Kokoro say the same 20 sentences. Other readers say other texts.

**Readers:** ten of CMU ARCTIC (16 kHz, 5 men, 5 women), eight of HiFi-TTS (44.1 kHz, near microphone, quiet), and others that are on this machine. Recordings are only measured, never published.

**Tests of the measure** on made vowels with known faults: white change of the period, slow wander, noise, pitch 90 to 260 Hz, moving pitch. *It is good enough if* the value falls with each fault in steps, and the correction for pitch brings the same fault at 90 and 130 Hz (men), 170 and 230 Hz (women) to within 1.5 dB.
Second measure, another method (`../pulse-20261229/scripts/regular.py`, no pulse times): irregular over regular part from period to period at 1 to 3 and 3 to 7 kHz, change of the period, and how much the noise beats with the period.

## 4. Rule and forecast
**Outside the range** = after the corrections, our value in a band is over the highest of the real readers of its sex, or over all but one of them AND more than 2 dB over their middle by more than 1.6 standard deviations of the readers. **Inside** = else. If a voice is inside in both bands over 1 kHz, by both methods, I say so and make no repair for it.

| forecast (I) | man | woman |
|---|---|---|
| middle and range of the readers, 1 to 2.5 kHz | 5 dB, 2 to 9 | 12 dB, 7 to 18 |
| the same, 2.5 to 5 kHz | 2 dB, 0.5 to 5 | 6 dB, 2 to 11 |
| Kokoro in this range | low end | middle |
| our voice | inside (75 %) | at the top end or outside (60 % outside) |
| change of the period from pulse to pulse in loud voice | ours 0.3 %, readers 0.5 to 1 % | the same |

## 5. Log
