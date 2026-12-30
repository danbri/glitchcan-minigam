# Wrong constants or a model that is too poor? (started 30 December 2026, 14:44 UTC)

Branch `wip/geckospeach-constants`, from `wip/geckospeach-fit`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 7 were written and pushed before any number of this work.

## 1. The question
`../network-or-engine-20261230/README.md` (sections 17 and 18): with controls fitted to each single sentence, the man of today's engine does not come nearer to his teacher in the opinion models. The same search finds controls that exist. So the limit is in the engine: in its fixed constants, or in the model itself. In all arms of that work the constants stood still. Here they move.
This is no text to speech. Each fit hears the teacher's sound of the sentence.

## 2. The arms
Teacher, sentences, start, losses, weights, rates and steps (400) are those of arm (a) of the older record. Everything runs in the training copy of the engine (Python, 16 kHz).

| name | what may move |
|---|---|
| `now` | nothing |
| `a` | the 29 controls of each sentence, and each closing by at most 0.6 ms |
| `d` | as `a`, and the constants of the voice. One set for f1, f2, f3 and f4 together: in each step all four sentences vote |
| `d` on f5, f6, f7 | the constants of the line above stand still; only the controls and closings move, from the same start as `a` |
| `e` (only if there is time) | as `d`, and one change of the model, chosen by the map of section 5 |

f5 to f7 decide. f1 to f4 are only told, because their constants heard them.

## 3. The constants that move, and their limits
All start at the values of today, so step 0 is the sound of today (checked before the fit). After each step a value outside its limits goes back to the limit. "Usual" values are from the books (Fant; Flanagan; Stevens; Dang and Honda), from my memory (I), not looked up again.

| part | constant | today | limits | reason for the limits |
|---|---|---|---|---|
| Folds | usual pulse: 5 curves over the period, harmonics 1 to 24, and how their amounts follow softness, level and period (9 x 4 numbers) | learned | each number at most 1.5 from today | form of the flow; free in form, smooth in its cause |
| | new: harmonics 25 to 60 of the 5 curves (to 7 kHz) | 0 | each at most 1 | as above |
| | echo at the folds; mass of the air in the gap | 0.9; 0 | 0.6 to 0.98; 0 to 3 (part at 1 kHz) | closed folds to folds that leak |
| Tube | length | 17.5 cm | 15.75 to 19.25 cm | adult men |
| | width at 8 places, folds to lips | 0.5 cm at the folds, 1.7 cm in the mouth | today -0.25 to +0.4 cm in the throat over the folds, +-0.5 cm in the mouth | anatomy of men |
| | length of the hump of the tongue body and of the tip | 0.11; 0.06 of the tube | 0.07 to 0.18; 0.035 to 0.10 | tongue of 2 to 6 cm; tip of 1 to 3.5 cm |
| | two pockets beside the voice box: area, length | 0.6 cm2; 2.2 cm | 0.2 to 1.6 cm2; 1.5 to 3 cm | Dang and Honda |
| Losses | equal at all frequencies | 0.0027 for each cm | 0 to 0.011 | hard tube to 4 times today |
| | at the wall, equal at all frequencies (goes with 1 / radius) | 0.003 for each cm | 0 to 0.012 | as above |
| | **new: at the wall, grows with the root of the frequency** | 0 | 0 to 0.005 at 1 kHz | friction and heat of a hard smooth wall give 0.00094 |
| | walls that move: size, mass, resistance | 0.7; 1.5 g/cm2; 1000 | 0.2 to 2; 0.5 to 3; 400 to 4000 | soft tissue |
| Mouth to air | mass; resistance of the air in front of the lips | 1; 1 | 0.6 to 1.6; 0.5 to 2 | piston in a wall or in the open |
| Nose | length; area; loss; echo at the nostrils; loudness | 1; 1; 1; -0.9; 1 | 0.85 to 1.15; 0.5 to 1.8; 1 to 6; -0.95 to -0.5; 0.3 to 3 | anatomy |
| | new: two hollow spaces beside the nose: size; frequency | 0; 550 and 1700 Hz | 0 to 0.8; 300 to 900 and 1000 to 2600 Hz | Dang and Honda |
| Breath | spectrum (24 numbers) | learned | each at most 1.5 from today; the sum as today | |
| | new: its size over the period, in 2 bands and 12 parts, times today's | 1 | 1/4 to 4 | |
| Hiss | spectrum (24 numbers); how strongly it beats with the voice | learned; 0.25 | at most 1.5 from today; 0 to 1 | |
| Microphone | size (24 numbers) | learned | at most 1.5 from today; the sum within +-26 dB as today | |
| | new: phase (8 slow sines on the scale of the ear) | 0 | each at most 1 radian | a real microphone turns phases slowly |
| Other | hum through the closed mouth, noise floor (level, 24 numbers), extra size at a stop's opening (2) | learned | at most 1.5 from today | |

The page's engine works sample by sample. It has no loss that grows with the root of the frequency in each slice and no phase filter. So a gain in the copy is not yet a gain on the page.

## 4. Measures
As section 4 of the older record, on equally prepared sounds: UTMOS22, NISQA-TTS, near frame of WavLM layer 6 (x 100, less is better). **Each score is the mean of four noises** (99, 1, 2, 3). Pairs of the same sentence, standard errors over sentences.
**The way of the spectrum loss** = (`now` - arm) / (`now` - lowest). Lowest: the loss of our own sound against itself with another noise. The older record has 16 % for (a), 31 % for (b).

## 5. The map of the error that remains
For `now`, `a` and `d`, all by kind of sound (vowels; nasals; L R W Y; voiced stops and hisses; hisses without voice; stops without voice and H; silence):
1. **Size** in 8 bands: mean distance and mean signed distance in dB.
2. **Place in the period**: energy of the regular and of the irregular part, in 5 bands and 5 parts of the period (`cells()` of `net3.py`), only for even voiced periods.
3. **Phase** of the harmonics in 5 bands.
4. **Time**: error in the first and last 20 ms of each sound against its middle.
From each number I take away the same number for our own sound with another noise. What remains is the error that the engine could still lose. The map also gets the share of each kind and band in the whole spectrum loss.

## 6. Decision (written before the numbers)
Loss = teacher minus `now`. Share = (arm minus `now`) / loss from the means over f5, f6, f7; the score is the mean of the shares of UTMOS22 and NISQA-TTS.

| result on f5 to f7 | what follows |
|---|---|
| `d` has a share of 1/3 or more, both opinion models are not worse than `now`, and the near frame is not worse by 2 standard errors | the constants were wrong: a trial person (a data file, off by default), test on 24 other sentences with today's network, also words in noise |
| `d` gets better in the losses, but the share is under 1/3 | the constants are not the reason; the map decides which change of the model comes next |
| `d` is good on f1 to f4 and not on f5 to f7 | the constants learned four sentences by heart |

Three sentences are few. If the error of the share reaches over 1/3 on both sides, I say "not decided" and add f8 if there is time.

## 7. Forecasts (I, before any number)

| | f1 to f4 | f5 to f7 |
|---|---|---|
| way of the spectrum loss, `a` | 16 % (known) | 16 % |
| way of the spectrum loss, `d` | 35 % | 28 % |
| share of UTMOS22, `d` | 0.2 | 0.1 |
| share of NISQA, `d` | 0.3 | 0.2 |
| near frame, `d` against `now` | -3 | -2 |

I expect that the constants help the losses clearly and the opinion only a little, so that `d` does not pass. Of the constants I expect the largest movement in the phase filter, the microphone and the breath over the period, and little in the length. In the map I expect the largest rest in the vowels over 2 kHz, in the irregular part, in the open half of the period.

## 8. Log
- 14:52 UTC (M): the new copy of the engine with free constants gives the sound of the old copy at the start (error -120 dB), and its gradients agree with small steps by hand for all 41 groups of constants but `ws` (0.012 against -0.004; the amounts by softness, level and period, very bent there; it has one weak direction). 801 numbers move.
- 15:39 UTC (M): the common fit of f1 to f4 is ready (400 steps, 46 minutes on the shared machine). Spectrum loss, mean of four: `now` 2.485, `a` 2.328, **`d` 2.270**, arm (b) of the older record 2.157. HuBERT 0.592, 0.517, 0.450; size 2.70, 2.47, 2.33 dB; phase 0.811, 0.666, 0.599; noise 6.0, 0.9, 0.9 dB. So the constants take the spectrum loss only a little farther than the controls alone. The held-out sentences run now.
