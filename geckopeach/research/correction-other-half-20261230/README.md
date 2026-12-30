# The other half of the man's loss of opinion (started 30 December 2026, 21:16 UTC)

Branch `wip/geckospeach-correction-half`, from `wip/geckospeach-correction`. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of this work.

As in [the first correction](../learned-correction-20261230/README.md): a correction that a network learned is **not physics**. The physical engine makes the sound; a small network changes the size and the phase of each pulse, and the size of the noise.

## 1. Question
The correction for each pulse gives back about half of the man's loss of opinion (loss: Kokoro `am_michael` minus our engine). Why does the other half stay? What gets a clear part of it for NEW sentences, in real time?

Known (M, first correction): 0.52 on 23 choice sentences, 0.50 on 24 test sentences, 0.57 inside the engine. A control that also sees the teacher's fine spectrum: 0.59 and 0.57. The best amount is 0.75 of what the network says: at 1 NISQA still goes up and UTMOS22 goes down.

Possible reasons:
- **F, the form.** 32 sizes and 16 phases for each pulse, 24 noise sizes at 4 places of each period cannot make the teacher's sound.
- **D, the distance.** The distance of the learning (sizes and complex values of spectra) has its lowest value at a sound that is not natural.
- **K, the knowledge.** The controls do not tell the network what the pulse of this moment is. Then the best mean is smooth, and only chance or a judge can give life.
- **L, too little learning.** The control `fine` learned only 12 minutes.

## 2. First: the reason, without a new network
12 choice sentences (`v01` to `v06`, `v08` to `v13`), true picture, four noises, the common preparation, UTMOS22 and NISQA-TTS.

1. **Direct fit.** The numbers of the form itself move for each sentence (no network), with the distance of the first work. It hears the answer: it is a limit, not a voice.
   - `fit`: the form of today (48 + 96 numbers for each pulse).
   - `fitfine`: 80 sizes, 40 phases, noise 40 sizes at 8 places.
   - `fitproper`: the form of today, but with a distance that also rewards a true size of the noise: distance(ours 1, his) + distance(ours 2, his) - distance(ours 1, ours 2), with two noises and no chance numbers.
   Compared with `small` at 0.75 and at 1, `finemean` at 0.75, and the free filter of `constants.md` (0.48; 0.40 to 0.56 there, on other sentences).
2. **What is smooth?** Measured in the same way for the teacher, a second good Kokoro voice (`am_fenrir`, or `am_puck`), `now`, `small` at 0.75 and 1, and `fit`:
   - change of the size from pulse to pulse in 8 bands (spread of the difference of two pulses, dB);
   - level of the irregular part (the part that is not equal in two neighbour periods) at 2.5 to 7 kHz and at 0.7 to 2.5 kHz against the whole, dB;
   - depth between the harmonics under 1 kHz and at 1 to 2.5 kHz, dB;
   - speed of the changes: power of the size of each band at 4 to 16, 16 to 50 Hz, dB.
   Also: how many of the numbers of `fit` does `small` know (share of the power, for each kind of number)?
3. No exchange of parts between two voices: the check showed that the exchange itself makes damage.

**How the reason is chosen**
| what I see | reason | arm |
|---|---|---|
| `fit` under 0.7 and `fitfine` at least 0.15 over it | F | a finer form |
| `fitproper` at least 0.1 over `fit`, or the noise of `small` too weak by 1.5 dB or more | D | the proper distance, no chance numbers |
| `fit` 0.7 or more, and `small` knows under a third of the power of its numbers | K | a judge network from the learned pulse form; chance numbers |
| `finemean` far under `fit` | L | longer learning |

More than one can be true. At most three arms, at most 100 minutes of learning in sum. No arm learns on UTMOS22 or NISQA-TTS.

## 3. Arms that I have in mind (the choice comes after section 2, each with a forecast before its number)
- `proper`: today's form and network, started from `small`, with the proper distance.
- `judge`: started from the best form, with small judge networks on spectra of several lengths and on the wave folded by several periods, and a distance of their inner layers. Short runs test the weight and the rate. I look at UTMOS22 and NISQA apart.
- `chance`: chance numbers for each pulse, slow and fast, that the judge can reward.
- `finer`: more bands.

Data for the learning: those of the first correction (889 sentences, 55.6 minutes of `am_michael`, 1,314 versions).

## 4. Measures and test
- Choices: only the 23 choice sentences `v01` to `v24` (without `v07`).
- **Test, one time:** 24 new sentences, `data/texts-test.json` (`h01` to `h24`), written by me before any number, found in no other file of `geckopeach/` or `docs/` (M). Teacher's sound is made now, but no program of the arms reads it before the test.
- Folders: teacher, `now`, `small` 0.75 (today's correction), best arm, best arm with the correction of another sentence. Then the chain from text: `now`, today's correction, best arm, through the JavaScript engine if there is a JavaScript form, else through Python.
- UTMOS22 and NISQA-TTS (four noises); guards that no arm and no choice uses: DNSMOS, wrong words of Whisper small.en clear and in noise, clicks.

**Rule.** An arm is good if on the 24 new sentences its mean share is at least 0.15 more than that of today's correction, neither UTMOS22 nor NISQA is lower than with today's correction (by more than one standard error of the paired difference), the chain from text does not lose, and the cost of the correction is under 25 % of the engine. If yes: JavaScript as an option, equal to Python, and a page. If no: the limit in plain words.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| `fit`, share | 0.75 |
| `fitfine` | 0.85 |
| `fitproper` | 0.80 |
| the noise of `small` at 2.5 to 7 kHz against the teacher | 2 dB too weak |
| change from pulse to pulse, `small` against the teacher | 0.5 of his |
| part of the power of the `fit` numbers that `small` knows | 0.25 |
| `proper`, share on the choice sentences | 0.58 |
| `judge` | 0.65 |
| chance that an arm passes the rule | 30 % |

## 6. Limits
One voice, one teacher, two opinion models that can be deceived, sentences of 2 to 5 seconds. The machine is shared, 2 threads. `am_michael` is itself a made voice: his score is not the highest that a voice can have.

## 7. Log
