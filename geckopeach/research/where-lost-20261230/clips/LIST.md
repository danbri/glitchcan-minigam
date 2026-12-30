# The clips of "where does the naturalness get lost?"
`<text>-<woman|man>-<step>.mp3`. Texts: `k1` to `k6` (short), `p1` (one paragraph, each sentence said alone, for the teacher too). All: band to 11 kHz, -23 LUFS, mp3 128 kbit/s. Only one part changes from one step to the next.

| step | what you hear |
|---|---|
| `0teacher` | the synthetic teacher (Kokoro: af_heart for the woman, am_michael for the man), not our engine |
| `1heard` | our engine; it hears the teacher's sound, and has the teacher's times, pitch and closings of the vocal folds |
| `2even` | the same, but the vocal folds close by rule (even) |
| `3picture` | the same, but the picture of the sound comes from text |
| `4times` | the same, with our own lengths and pauses (the teacher's melody moves with the sounds) |
| `5melody` | the same, with our own melody: all from text |
| `6folds` | the same, with the repaired vocal folds of the person |
| `7person` | the present person: woman8 and man8 of people-live-8 |

More clips, to look inside the largest loss (they hold parts of the teacher's sound, so they are no text to speech; band to 7.3 kHz):

| name | what you hear |
|---|---|
| `1heard-sizes` | as `1heard`, but each harmonic and the noise beside it have the teacher's size, pulse by pulse |
| `1heard-voice` | as `1heard`, but all of the vocal folds' sound is the teacher's; only our stops and hisses stay |
| woman: `8trial-lighthiss` | `7person` with a shorter list `hiss` (`data/forms.json`, woman8light); a trial |
| man: `8trial-quick` | `7person` with the option `rough.quick`. The programs do not agree about it (UTMOS22 worse, NISQA better), so it is a trial and no repair |
| man: `9folds8` | the person folds8 of people-live-8, with less regular folds |
| `0teacher-7k`, `1heard-7k` | the teacher and `1heard`, made in the same way and with the same band (to 7.3 kHz) as the two clips above |

**To hear the largest loss: `0teacher-7k`, `1heard-voice`, `1heard-sizes`, `1heard-7k`.** Do not compare `1heard-voice` with `1heard`: `1heard` goes to 11 kHz and `1heard-voice` only to 7.3 kHz (measured: about 50 dB less sound at 7.5 to 11 kHz), so a listener also hears the band.

Texts: k1 I left my keys on the kitchen table again. k2 Could you turn the music down a little, please? k3 The train was late, so we walked home in the rain. k4 What did you have for lunch today? k5 She makes the best tomato soup I have ever tasted. k6 If it stays warm this weekend, we can eat outside. p1 My neighbour has a small garden behind the house. (and three more sentences)

Kokoro-82M is under the Apache-2.0 licence. No recording of a person is here.
