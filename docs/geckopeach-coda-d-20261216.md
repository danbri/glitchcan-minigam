# Geckopeach: coda /d/ and /b/ in clusters (2026-12-16)

Goal (owner: intelligibility first): fewer word errors from coda /d/ (deleted, or heard as N) and from /b/ in onset
clusters, with no loss elsewhere. Starting point: the voiced-stop record
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-stops2-20261216.md): both-judge voiced-stop
errors on 50 Harvard sentences, woman B/D/G 5/6/3, man 1/5/1.
Data, scripts, transcripts and clips: `geckopeach/research/coda-d-20261216/`
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/coda-d-20261216/README.md).
Lesson: the geckopeach skill, "Coda /d/ and /b/ after a nasal".

## 1. Which words fail

The base transcripts (50 sentences, four judges, clean and telephone) show that the failing /b/ and /d/ words are
mostly AFTER A NASAL, not in clusters as such:

| word (sentence) | context | heard as (base) |
|---|---|---|
| broke ("The soft cushion broke...") | /n b r/ | "rode", "wrote", "ruled" (both voices, all judges) |
| books ("...the seven books at once") | /n b uh/ | "whoops", "whips", "hooks", "mooks", "wooks" |
| boards ("...for making boards") | /ng b/ | "words", "modes" |
| bonds ("...sold fifty bonds") | /n d z/ | "bons", "bans", "barns", "buns" |
| stunned ("...stunned the young boy") | /n d dh/ | "stun the", "stunt" |
| crooked, oiled, rod, road | after a vowel or /l/ | "crook and", "oil", "rub", "robe" (fewer judges) |

## 2. Measurements against CMU ARCTIC (150 sentences per speaker)

References: CMU ARCTIC bdl (man) and slt (woman), 150 sentences each, PocketSphinx phone times with our phones
(`cref.py`). Engine renders of the same texts (`arc.sh`). Tool: `meas.py` (this folder). Tables: `meas-nd.txt`,
`meas-bon.txt`.

### 2.1 /b d g/ after a nasal: the closure is a nasal

Level in the middle half of the stop closure, dB re the middle of the nasal before it (0.06-2 kHz):

| stop, context | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| D after nasal, word-final (n 53-64) | -4.1 | -0.2 | -1.9 | 0.0 |
| D after nasal, word-medial (n 16) | -6.9 | -0.1 | -2.3 | +0.7 |
| B after nasal (n 4-6) | -8.9 | -0.2 | -5.2 | +0.2 |
| G after nasal (n 8-9) | -7.0 | -0.6 | -2.7 | +0.8 |
| D after a vowel, word-final (n 77-81), for comparison | -11.4 | -10.8 | -8.3 | -6.0 |

In 0.4-2 kHz the real closures after a nasal are 7-16 dB (bdl) and 3-8 dB (slt) under the nasal; the engine's 1-2 dB.
Cause (trace of "cushion broke", man): the velum starts to close `velumLead` 30 ms before the nasal ends, towards 0,
at `OMEGA.velum` 26 rad/s (critically damped). The port was 0.36 cm^2 at the start of the /b/ closure and still
0.07 cm^2 at its release. So the stop closure was a nasal murmur, the oral pressure stayed at 0.01-0.10 of lung
pressure, and the release had a weak burst: /nb/ was heard as /m/ or as nothing ("rode" for "broke"), /nd/ as /n/.

### 2.2 /b/ release before /r/ and rounded vowels: too slow

Time from the release (largest 1-8 kHz rise) until the 0.3-3 kHz level is within 6 dB of the next vowel's, ms
(median; word-initial /b/):

| next sound | bdl | engine man | slt | engine woman |
|---|---|---|---|---|
| /r/ (n 4-5) | 15 | 38 | 10.5 | 42.5 |
| rounded vowel (n 4-5) | 9 | 24 | 9 | 14.5 |
| other vowel (n 43-44) | 9 | 15 | 8 | 9 |
| /l/ (n 6) | 30 | 17.5 | 10.5 | 13 |

Cause: a critically damped articulator opens at a speed proportional to its target. From the closure (lips at 0,
target -0.35 cm^2) to a rounded target of 0.4-0.8 cm^2 the lip area grew at about 5-10 cm^2/s; to an open vowel at
40-60 cm^2/s. Also, before /r/ the /r/'s own lip target (0.6 cm^2, from its gesture lead) opened the /b/ closure
20 ms before the release command, slowly. A slow labial opening is the cue of /w/ (the "/w/ release" work found the
same cue the other way round): "books" was heard as "whoops", "broke" as "rode".

(Sections 3-6 follow when the judges finish.)
