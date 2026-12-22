# Dance on the spot to live sound

22 December 2026. Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/dance/

The owner asked: "Could an ana like agent dance to spontaneous unpredictable music?" and then "yes, start the dancing subagent, live sound on the spot".

No dance clip, no keyed curve and no formula from beat to motion is in this work. A small network drives the muscle pairs of a simulated body. The page cannot set a pose.

## What is learned and what is designed

| part | file in `lucidleangoose/rummage/src/d3` | how it was made |
|---|---|---|
| Ears: level and onset strength of three bands, each 10 ms | `ears.rs` | designed |
| Delay of the ears, 50 to 100 ms, and noise | `ears.rs`, `Nerve` | designed |
| Sense of the beat | `pulse.rs` | designed; its 19 numbers were tuned on practice music |
| Posture, balance and step reflexes | `world.rs`, `step.rs` | designed (earlier work) |
| Level head, weak pull of the arms to a relaxed place | `dance.rs`, `tone` | designed |
| Which muscles pull, when and how much | network, 183 senses and more to 31 drives | learned by practice |
| Style: ten numbers | `dance.rs`, `Style` | the meaning is designed; how to do each one is learned |

The network gets no title, no tempo, no beat number and no phase from the music generator. Only the judge of the practice knows the true beat.

## The ears

The sound is changed to 16,000 samples a second inside the ears, so a page with 44,100 or 48,000 hears the same as in practice. Bands: below
160 Hz, 300 to 2,500 Hz, 4,000 to 6,500 Hz. The level is measured against the loudest sound of the last seconds, so the volume of a microphone does not matter much.

## The sense of the beat

A crowd of about 4,400 small clocks. Each has a period (0.36 to 1.0 s) and a place in it, and says when the next sound will start. Clocks that predict the onsets
well get more belief. A memory of about 4 s (does the sound repeat after one, two or four periods?) helps to choose the period. One smooth oscillator,
the inner pulse, follows the winner and runs ahead by the delay of the ears. The method is the bar pointer filter (Whiteley, Cemgil and Godsill 2006) with beat states
(Krebs, Böck and Widmer 2015), forward only.

Test alone, on tracks that the tuning did not use, from the practice families: `pulse3 test`, `pulse3 taps`.

## Music

`band.rs` makes all music in code: 13 families of patterns, with new patterns, timbres, layers, tempo (70 to 160), swing, drift, missing hits, fills, jumps, stops, quiet and loud parts for each
track. Families 0 to 7 (house, rock, hip-hop, dembow, arpeggio, breaks, funk, swing) are for practice. **Families 8 to 12 (waltz, bossa, drums in six,
bells, plucked chords) are only for the final test.** 7 % of the practice tracks are noise with no beat.

## The judge of the practice, and the tricks that it must stop

The judge watches 13 motions: height and side shift of the mass centre, turn of the pelvis, twist and bend of the chest, head, difference of the knees, and each hand in three directions. For each motion it
finds the part that keeps a fixed relation with the beat: one cycle in 4 beats, 2 beats, 1 beat or half a beat, with the turning points on the beat, up or down. Any of these relations is good.

| trick | what stops it |
|---|---|
| One small knee bounce | Each kind of motion has its own limit. More of the same motion gives nothing. The style says which kinds count most, and it changes each 5 to 10 s |
| Fast shaking | Only four slow relations count. Motion with no relation costs, and so do acceleration and fast changes of the drive |
| Motion a little late | The part a quarter cycle off is subtracted |
| Large motion at all times | The wanted size follows the strength of the music. Too much costs |
| Motion in silence | In a stop or in noise only stillness pays |
| Extreme poses | Joints near their stops, a leaning trunk and a turned pelvis cost |
| Steps and falls | Each step costs; a fall ends the trial |

## Rebuild the page

```sh
cd lucidleangoose/rummage
RUSTFLAGS="" cargo build --release --manifest-path dance-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/dance_page.wasm ../docs/studies/dance/dance.wasm   # then raise ?v= in dance.js
```

Programs: `pulse3` (ears and beat), `stand3` (the body with no network), `dance3` (practice), `danceexam3` (test). Checks of the page: `dance-page/live.cjs` (real sound), `dance-page/shot.cjs` (pictures).
