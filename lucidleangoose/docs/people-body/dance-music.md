# Music for the dancer

23 December 2026. The owner listened on a phone and asked for better music. Before that, the music was the test band (`band.rs`), which makes patterns for practice.
The first aim of the project was to see if she can dance to spontaneous, unpredictable music. So the new music is composed while it plays, and it can still surprise her.

**Nobody has judged the sound by ear in this work.** The program that wrote it cannot listen. All statements below are measurements, or they are marked as an opinion.

## State
| Part | State |
|---|---|
| House, funk, twelve-eight | sounds tuned with numbers, clips below |
| Disco, dembow, hip-hop, drum and bass | grooves, harmony and forms are written; levels are even; the sounds have their first settings |
| App | the new music is the default sound of `#ana?do=dance`; the old band is "Test band" in the settings |
| Practice | not changed; `band.rs`, the ears, the pulse and `dance.wasm` are the same files |

Clips, all with the present sounds (the first house clips had an older piano and older drums):

| Clip | Content | Loudness, true peak (MP3) |
|---|---|---|
| [house](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/dance/music/house.mp3), 68 s | groove, build, return | -13.0 LUFS, -2.1 dB |
| [house-break](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/dance/music/house-break.mp3), 62 s | full part, break at 16 s, build, return at 40 s | -13.3 LUFS, -2.1 dB |
| [funk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/dance/music/funk.mp3), 62 s | groove, break at 9 s, build, return at 38 s | -13.9 LUFS, -1.9 dB |
| [twelve-eight](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/dance/music/twelve-eight.mp3), 63 s | groove, break at 9 s, build, return at 35 s | -13.4 LUFS, -1.6 dB |

## How it is made
| Part | File in `lucidleangoose/rummage/src/d3` | Content |
|---|---|---|
| Sounds | `synth.rs` | oscillators, two-operator tones, plucked strings, drums from sine waves, noise and filters, chorus, echo in time with the beat, a small room, a limiter that looks 64 samples ahead |
| Style book | `book.rs` | for each style: tempo, swing, timing of each instrument in ms, drum patterns, bass lines, chord rhythms, progressions, forms. Only data |
| Composer and player | `tune.rs` | key, voice leading, melody, sections, fills, surprises, change to the next song, mix |
| WebAssembly | `../tune-page` | the exports `t_...` for the app; a file of its own (`src/engine/ana/tune.wasm`), so `dance.wasm` does not change |

- **Form.** 64 to 112 bars, 160 to 204 seconds. Sections of 4, 8 or 16 bars: intro, groove, lift, break, build, drop, bridge, outro. Each section changes the parts that play or the chords. There is a fill at the end of each 8 bars.
- **Harmony.** Two progressions of four chords for each song. Each chord takes the position with the smallest movement from the chord before. The kick is tuned to the tonic or the fifth.
- **Melody.** A motif of two bars, an answer, the motif again with a changed second half, and an ending on a rest tone. 160 motifs are drawn, and a small critic keeps the best (size of the jumps, range, one highest tone, last tone in the chord). The second melody of a song keeps the rhythm of the first.
- **Next song.** It starts in a near key. If its tempo is within about 15 %, the tempo changes slowly during the last four bars.
- **Surprises.** At the start of four bars, by chance: silence for two or four beats, few parts, drums alone, backbeat at half speed, another tempo, a higher key.
- **Truth.** `beat`, `bpm` and `on` go to the display and to tests, never to the dancer.

### Instruments that all styles share
A comment about one of these is repaired in one place.
| Instrument | Place | What it does |
|---|---|---|
| Electric piano | `EP` in `book.rs`, `Osc::Tine` in `synth.rs` | two bars 2 cents apart; two bell partials (6.3 and 17.6 times the tone) that fall in 0.11 and 0.02 s, the body in 1.5 s; a harder stroke gives more growl, bell and even partials |
| Snare | `Hit::Snare` | two tuned modes (1 : 1.59) with their own fall, wires that start about 1 ms later, a stick; a harder stroke is longer and brighter |
| Hand drums, toms | `Hit::Conga`, `Slap`, `Tom` | three modes of a round skin (1 : 1.59 : 2.30), short noise of the hand |
| Bell | `Hit::Bell` | six partials that are not in tune with each other; the high ones fall first |
| Room of the drums | `Kit::room` | funk 0.3, all others 1 |

Each hit and each note differs a little from the last one: fall, balance of the modes, colour of the noise, start of the hat wave. The strength of the kick does not vary by design.
Funk has its own bass: a string struck with the thumb (`Osc::Thumb`).

## Measurements
Tools: `tune3` (in `rummage/src/bin`), ffmpeg `ebur128` for loudness and true peak. The numbers are from the WAV of each clip.

| Number | house | house-break | funk | twelve-eight |
|---|---|---|---|---|
| Loudness, LUFS | -11.7 | -12.0 | -12.5 | -12.0 |
| True peak, dB | -1.6 | -1.5 | -1.2 | -1.5 |
| Loudness range, LU | 1.8 | 4.2 | 2.9 | 4.3 |
| Spectrum 63 Hz to 8 kHz, dB for each octave | -2.7 | -2.5 | -2.4 | -2.4 |
| Tone in the scale of the key | 85 % | 87 % | 84 % | 86 % |
| Marks of the jump test | 6 at one place | 0 | 8 at three places | 0 |

- DC is under 0.0003 in all four. A pink sound is flat in the spectrum row, so the music is darker than pink.
- The tone in the scale includes the drums and the blue notes of the chords (for example the major sixth in funk), so 100 % is not possible.
- The marks in funk come from the bass string alone (test with single parts): each turn of a string has a sharp corner. The marks in house are probably the wave of the bass too; this is not proved.
- Levels between styles, 40 s from second 40, two songs each: -11.1 to -13.3 LUFS before the last trim, dembow -10.6. Dembow, disco and drum and bass then got a trim of -1.3, +0.4 and -0.5 dB. After it, the means of the seven styles are between -11.5 and -12.5 LUFS. One disco song is still at -13.2.
- Above 300 Hz, which is about what a phone speaker gives, the bass of funk is at -27 dB and its chords at -25 dB. This is a calculation, not a phone test.

### The bass and her sense of the beat
In the first clip version she lost the place of the beat in one song of six: she put the beat between the kicks. The test with single parts showed the cause: the bass, not the chords or the drums. A bass line with all its low notes between the kicks sounds to her like the kick.
The repair is in the arrangement: the line starts each half bar with the kick, the notes between the kicks are one octave higher, notes on the beat are stronger, the bass gives way more to the kick, and it has less of its lowest tone. The harmonics became stronger.

| House, her ears and pulse | Songs | On the beat within 70 ms | Worst song |
|---|---|---|---|
| Version of the clip `house` | 6 of 60 s | 79 % | 7 % |
| Less low tone | 8 of 60 s | 93 % | 54 % |
| New bass line | 12 of 80 s | 97 % | 77 % |
| New bass line, the first six songs | 6 of 60 s | 92 % | 69 % |
| Old band, house | 6 of 60 s | 90 % | 39 % |

Compare only rows with the same number and length of songs.

### Loud chords just before the beat
In funk with the better piano she was on the beat only 78 % of the time. With drums alone it was 99 %, with drums and bass 98 %, with drums and chords 79 %. Chords one sixteenth before the beat pulled her by a quarter of a beat.
The chord rhythms now have fewer of these strokes, and the chords are quieter. **This made the funk chords a little less syncopated than they were first written.** In funk and twelve-eight the bass also starts with the kick, and the kick plays on beat 3.

### All styles against the old band
Beat test: six songs of 60 s for each row. "Right tempo" is within 5 % of the tempo, its half or its double. Dance test: the live network, six dances of 30 s. The number is the share of her motion that is in time; "other place" is the same motion against another place of the song.
All rows were made before the last level trim.

| Music | Right tempo | On the beat, 70 ms | Worst song | Motion in time | Other place |
|---|---|---|---|---|---|
| House | 98 % | 93 % | 66 % | 0.56 | 0.09 |
| Funk | 100 % | 85 % | 57 % | 0.39 | 0.05 |
| Disco | 100 % | 93 % | 69 % | 0.50 | 0.06 |
| Dembow | 97 % | 88 % | 71 % | 0.35 | 0.10 |
| Hip-hop | 100 % | 83 % | 38 % | 0.36 | 0.05 |
| Twelve-eight | 100 % | 88 % | 64 % | 0.32 | 0.07 |
| Drum and bass | 100 %, all at half speed | 92 % | 83 % | 0.30 | 0.18 |
| Old band, house | 100 % | 90 % | 39 % | 0.50 | 0.11 |
| Old band, rock | 99 % | 99 % | 96 % | 0.50 | 0.15 |
| Old band, hip-hop | 92 % | 92 % | 61 % | 0.28 | 0.05 |
| Old band, dembow | 100 % | 100 % | 98 % | 0.48 | 0.15 |
| Old band, arpeggio | 100 % | 100 % | 100 % | 0.49 | 0.15 |
| Old band, breaks | 94 % | 90 % | 69 % | 0.39 | 0.15 |
| Old band, funk | 98 % | 93 % | 74 % | 0.45 | 0.16 |
| Old band, swing | 100 % | 100 % | 100 % | 0.51 | 0.10 |

No falls and no steps in any row. All styles are over the limit of 80 % on the beat that was set for the default rotation, so all seven are in it. Hip-hop (83 %) and funk (85 %) are the nearest to the limit.

### Cost
WebAssembly in Node, blocks of 2048 samples, CPU time of the process, 30 or 60 s for each style: 2.7 to 8.2 % of one core over several runs on a busy machine (disco is the highest). In runs one after the other the new piano and drums cost up to 3 points more than the first sounds. The longest block took 12.5 ms for 43 ms of sound. The file has 240 kB.
Not measured on a phone.

### The whole app
`scripts/ana-music-browser.mjs` runs the built app in headless Chromium in real time, with taps, without drawing the 3D picture. Results of 23 December on a machine with a load of about 30:
- Sound starts with the first tap, in stereo. No gap in the schedule of the sound blocks in 60 s. In one earlier run the page stopped for 0.48 s and there were two gaps; the music is now made 1.2 s ahead (before: 0.45 s).
- Her beat line against the true beat, looked at each 3 s, limit 90 ms: 12, 13, 5 and 14 of 16 looks in four runs with four different songs. The run with 5 fits the worst songs of the beat test, but its song was not kept, so the cause is not known. In the run with 14 the two others were half a beat away for one look only.
- Another kind of music, New music, pause and go on, stop, a second start, Test band and back to the music work. The tempo slider follows the song.

### Why her beat was sometimes wrong on the page
In two runs of the app the shown beat was near the true beat in 5 of 16 looks only, and once the page said that she hears silence while music was on. There were four causes. Three were faults of the page and are repaired; one is hers.

1. **The page read an old state (repaired).** `dance.js` gave the sound module the state after her last body step, not the state now. All blocks of sound that came in one picture got the same old beat, so the marks of the strip were late by up to the time between two pictures. On the loaded test machine that is 0.2 to 0.9 s. Proof: song 102 in the browser and in a replay had the same 583 blocks and the same tempo, but the errors were −217 to +234 ms in the browser and −18 to +4 ms in the replay. After the repair the browser is within 7 ms of the replay. Her own sense of the beat, and so her dance, did not have this error.
2. **Her ears got the sound over a way with a changing delay (repaired).** The tap in the audio path gives its blocks to the page when the page has time. `tune-page/clock.mjs` with blocks up to 0.3 s late: her beat is −164 to +121 ms off (5 to 95 % of the time). The music is made here, so now she gets the same samples directly, at the time when they are heard: −32 to −11 ms. The microphone, a sound file and the drums still use the tap.
3. **The page made too little music when it drew slowly (repaired).** The step that fills the 1.2 s added only four blocks for each picture above 0.7 s. In the test, a page with a picture each 0.8 s or slower had gaps, and from about 1.5 s she really heard silence. Now a slow page gets at once what it needs, up to 2 s. A page with more than about 2 s between pictures still has gaps. This fits the text about silence, but that run has no log that proves it.
4. **She loses the beat in some songs (open).** Song 931822 (funk), the song of one of these runs, does the same without a browser: 39 % near the beat. She was already 0.1 s early before a surprise changed the tempo from 107 to 97; then she had the right tempo, but was up to half a beat away for about 30 s. The live network danced to it: no fall, and her limbs followed her own beat (0.65 to 0.82 of the change in speed) more than the true one (0.38 to 0.80). Two bars with a plain kick after the change of tempo did not help (27 %), so that change was not kept.
   In 30 songs of 72 s from the app she was within 90 ms of a true beat for 90 % of the time with some surprises, and for 93 % without. The worst songs: 28 % and 35 %.

`clock.mjs` runs the real `sound.js` with an audio clock made in the test, for a fast page, a late loudspeaker (0.2 s), slow pages, late ears and stalls: at the start, after a pause, after a change of style, and after stop and start. With songs that she follows, her beat is 7 to 36 ms early (5 to 95 % of the time), by design about one picture; the dots of the strip are at 0 ms. The test takes the delay that the browser reports as true. A phone or a wireless loudspeaker that reports a wrong delay is not covered. `clock.mjs` cannot see cause 1, because it reads the state itself; `scripts/ana-music-browser.mjs` checks that with a fixed song.

After the repairs the browser test showed 16 of 16 looks within 9 ms (song 102, a page with up to 0.4 s between pictures in the last looks). In the same run she fell once, a few seconds after stop and start. This is open: 40 starts with a stop between two songs and 20 songs of 90 s without a browser, with an even and an uneven page, gave no fall.

This work also repaired an older fault: after Stop, up to two seconds of sound stayed in the queue of the audio clock and played on top of the next start.

## Weak points
1. No ear has checked the sounds.
2. House: the level of groove and return differs by about 1 dB only. The contrast comes from the break and the build.
3. In dembow, funk and hip-hop she finds the beat less often than in the old band with the same name.
4. Practice had no music like this. The network was not trained again.
5. Disco, dembow, hip-hop and drum and bass have first sounds.
6. Surprises and the change from song to song have no test of their own, except that the sound goes on without breaks.
7. Six songs and six dances for each style are few; differences of a few points say little.

## Run it
```sh
cd lucidleangoose/rummage
cargo run --release --bin tune3 -- wav 0 2 60 out.wav      # style, number of the song, seconds
cargo run --release --bin tune3 -- score 0 2               # chords, bass and melody as text
cargo run --release --bin tune3 -- sounds                  # level of each instrument, all and above 300 Hz
cargo run --release --bin tune3 -- beat 6 60               # her sense of the beat, new music and old band
cargo run --release --bin tune3 -- dance ../docs/studies/dance/dance-policy.bin 6 30
RUSTFLAGS="" cargo build --release --manifest-path tune-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/tune_page.wasm ../src/engine/ana/tune.wasm
node tune-page/cost.cjs && node tune-page/page.cjs         # cost, and the sound path in a browser
node tune-page/heard.cjs 1 66 0.2 -1 931822                # her tempo, true tempo and error for one song of the app
node tune-page/clock.mjs                                   # ears, sound clock and display on one time line
node tune-page/body.cjs 931822                             # the live network on one song
cd .. && npx vite build && node scripts/ana-music-browser.mjs   # the whole app
```
