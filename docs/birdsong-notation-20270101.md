# Birdsong to notation (1 January 2027)

Page: https://danbri.github.io/glitchcan-minigam/birdsong/notation/
One bird: add `?bird=wren` (also `blackbird`, `robin`, `song-thrush`, `skylark`, `chiffchaff`, `blackcap`, `nightingale`, `tawny-owl`).

Owner, 2027-01-01, verbatim: "basically to get from an audio recording of a bird to human playable / singable notes in
some sort of standard notation. All birds. Uk centric. Blackbird is great"

## Method (`birdsong/notation/transcribe.js`, all in the browser)

1. `track`: spectrogram (10.7 ms window, 5 ms step; 32 ms window when the voice is below 1300 Hz), removal of steady
   background, an echo mask that falls 65 dB per second, and a best path through the four strongest peaks.
2. `segment`: the path becomes notes. Breaks: silence, a jump of more than 2.5 semitones in 5 ms, or a dip in level.
   Fast regular pitch movement becomes a trill. Other moving notes become held pitches joined by slides.
3. `arrange`: slows the song (default 4 times), moves it by whole octaves into the range of the player, rounds to semitones
   (or to one major key), and finds the sixteenth-note length that fits the onsets best. Notes outside the range move
   by an octave; the page gives the number.
4. Output: ABC (drawn with abcjs 6.7.3, MIT, in `third_party/abcjs/`) and MusicXML 4.0. No time signature; one bar per phrase.

## Tests

- `node birdsong/notation/check.mjs`: known melodies, sung by the modelled voice, with noise and a synthetic echo. All
  pitches are correct for songbird range, 40 ms notes near 4 kHz, low notes and repeated notes. Onset error is 15 ms or less.
  The settings were adjusted on these same tests, so they show that the code works, not its accuracy on new birds.
- Nine real recordings: the detected notes were drawn over the spectrograms and examined by eye. Skylark, wren and chiffchaff agree
  well. Robin and blackbird have more missed or doubtful notes, because of echo and fast passages. No musician has
  compared the scores with the recordings, and there is no figure for accuracy on real birds.

## Recordings

12 s extracts, filtered and level-adjusted, in `birdsong/notation/audio/`; names, places, licences and links are in
`examples.json`. Skylark, wren (david m, Malton) and chiffchaff (Vincent Duseigne) are CC BY 3.0. The others are marked public
domain. Three are from England (song thrush in Devon; skylark and wren in Yorkshire); the others are UK species recorded
elsewhere in Europe.

## Limits

- One singer at a time, the loudest. A second voice of the same bird is not written.
- Dense rattles (wren) are missed. Noisy calls (crows, magpies, sparrows) give only rough pitches. Calls below 350 Hz (bittern) are ignored.
- Rounding to semitones moves each note about 25 cents on average. There are no quarter-tone signs.
- Not tested on iOS. MusicXML is well-formed, but it has not been opened in MuseScore or Sibelius.
- It does not identify the species.

## Next steps

1. A musician plays three scores and marks the errors.
2. Write rattles as repeated notes with a tremolo sign.
3. More UK recordings: cuckoo, great tit, chaffinch, curlew, wood pigeon, yellowhammer.
4. Find repeated motifs, so that a phrase that returns is written the same way.
