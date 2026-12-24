# A better teacher: which real speech could the voice learn from? (started 2026-12-24, 18:59 UTC)

Branch `wip/geckospeach-teacher`. No voice is trained in this work: search, measurement, one small test of the engine, and a plan.
Reason: `../ladder2/README.md` section 11. The owner heard the real recording of our teacher (CMU ARCTIC `bdl`) as a machine in 3 of 4 clips.
"Measured" = a program measured it. "Inferred" = we think so. No person has listened to anything here.

## 1. Forecast (written 18:59 UTC, before any download and before any measurement of this work) [inferred]

1. **Is `bdl` flatter than ordinary good readers?** Yes, but not by much: his pitch spread and pitch speed are 10 to 20 % under the median man who reads books for LibriVox; about one man in three is flatter than he is. In the 18 speakers of ARCTIC he is in the middle.
2. The spread of the phone lengths and of the vowel levels differs by less than 10 %. The largest difference is in the pauses and in the changes from sentence to sentence, which single sentences of 3 s do not have.
3. Talk (DailyTalk) is livelier than reading: pitch speed 20 to 40 % over `bdl`, rate 10 to 20 % faster, shorter turns.
4. The LibriVox recordings have sound to 14 to 20 kHz (MP3 of 64 or 128 kbit/s), more noise and more room than ARCTIC; in DailyTalk the room is the smallest fault.
5. The engine can say the best candidate with 2.8 to 3.4 dB (`bdl` 2.7), if the tube has the length of the speaker. With the tube of `bdl` it is 0.5 dB worse.
6. So the recording of a livelier man will be called "Person" more often than `bdl` by a listener: 70 %. This work cannot test it.

**Rule for "good candidate", before the measurements:** licence without NC and with the right to pass on a clip; one man with at least 30 minutes with text; real sound over 8 kHz (energy of S at 8 to 11 kHz not more than 20 dB under that at 4 to 8 kHz); noise in the pauses at least 45 dB under the speech; pitch speed AND pitch spread over those of `bdl` by more than 2 SE.
**Rule for "bdl is really flatter":** he is under the 25 % point of the men of LibriTTS in at least two of: pitch spread, pitch speed, level spread, length spread, all measured with one program.

## Stopped (2026-12-24, 19:45 UTC)

The owner heard `bdl` as a person in the one-minute test (9 of 10 points, `../real/README.md` section 6). So the teacher stays and this search stopped before its measurements were complete.
The programs for download, cut and measurement stay here for a later voice. Only the forecast was written; no result is claimed. One hint for later: the lively readers got 6 of 10 with a narrow band and 10 of 10 with the full band.
