# Music for the dancer

23 December 2026. The owner listened on a phone and said: "And make better music too!" Before that, the music was the test band (`band.rs`), which makes patterns for practice.
The first question of the owner was if she can dance to spontaneous, unpredictable music. So the new music is composed while it plays, and it can still surprise her.

**Nobody has judged the sound by ear in this work.** The program that wrote it cannot listen. All statements below are measurements, or they are marked as an opinion.

## State
| Part | State |
|---|---|
| House | first style, tuned with numbers, two clips |
| Funk, disco, dembow, hip-hop, twelve-eight, drum and bass | grooves, harmony and forms are written; levels and sounds are not tuned |
| App | the new music is the default sound of `#ana?do=dance`, the old band is "Test band" (on branch `wip/ana-music`) |
| Practice | not changed; `band.rs`, the ears and the pulse are bit-identical |

Clips: [house](https://raw.githubusercontent.com/danbri/glitchcan-minigam/wip/ana-music/lucidleangoose/docs/people-body/dance/music/house.mp3) (first version, groove, build, return),
[house with the break](https://raw.githubusercontent.com/danbri/glitchcan-minigam/wip/ana-music/lucidleangoose/docs/people-body/dance/music/house-break.mp3) (second version of the bass; full part, break, build, return).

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

## Measurements of house
Tools: `tune3` (in `rummage/src/bin`), ffmpeg `ebur128` for loudness and true peak.

| Number | Clip `house` | Clip `house-break` |
|---|---|---|
| Loudness, true peak (MP3) | -12.6 LUFS, -2.0 dB | -13.1 LUFS, -1.6 dB |
| Loudness range | 2.1 LU | 4.1 LU |
| Spectrum, 63 Hz to 8 kHz | -2.6 dB for each octave | -2.4 dB for each octave |
| DC | under 0.0001 | under 0.0001 |
| Places that the jump test marks | 1 | 0 |
| Break against the bars before it | not in the clip | 5 to 6 dB quieter |

A pink sound is flat in the spectrum row, so the music is darker than pink. Above 300 Hz, which is about what a phone speaker gives, the bass is as strong as the chords (-24 and -24 dB, song 4). This is a calculation, not a phone test.
The one marked place in `house` is probably the wave of the bass; this is not proved.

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

The rows use different numbers of songs, so compare the first and the last two rows, which use the same length and number.

### All styles against the old band
Six songs of 60 s for each row. "Right tempo" is within 5 % of the tempo, its half or its double. Only house is tuned.

The table comes with the next commit (the runs are not complete).

### Cost
WebAssembly in Node, blocks of 2048 samples, CPU time of the process, 60 s for each style: 2.8 to 3.8 % of one core of this machine. The longest block took 11 ms for 43 ms of sound. The file has 235 kB. Not measured on a phone.
The sound path of the app was tested in headless Chromium for about 30 s (`tune-page/page.cjs`): no breaks in the schedule, and she expected 122 at 122 and 110 at 110 beats a minute after a change of the slider.

## Weak points
1. No ear has checked the sounds. The electric piano and the drums are the least certain.
2. House: the level of groove and return differs by about 1 dB only. The contrast comes from the break and the build.
3. In the other styles she finds the beat less often than in the old band, most of all in funk and in twelve-eight. See the table. They are not tuned.
4. Practice had no music like this. The network was not trained again.

## Run it
```sh
cd lucidleangoose/rummage
cargo run --release --bin tune3 -- wav 0 2 60 out.wav      # style, number of the song, seconds
cargo run --release --bin tune3 -- score 0 2               # chords, bass and melody as text
cargo run --release --bin tune3 -- beat 6 60               # her sense of the beat, new music and old band
cargo run --release --bin tune3 -- dance ../docs/studies/dance/dance-policy.bin 6 30
RUSTFLAGS="" cargo build --release --manifest-path tune-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/tune_page.wasm ../src/engine/ana/tune.wasm
node tune-page/cost.cjs && node tune-page/page.cjs         # cost, and the sound path in a browser
```
