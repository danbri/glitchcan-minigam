# Dance on the spot to live sound

22 December 2026. Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/dance/

The owner asked: "Could an ana like agent dance to spontaneous unpredictable music?" and then "yes, start the dancing subagent, live sound on the spot".

No dance clip, no keyed curve and no formula from beat to motion is in this work. A small network drives the muscle pairs of a simulated body. The page cannot set a pose.

## State

The page now has an early network: 40 minutes of practice on a shared computer with 4 cores (10 million steps). Longer practice with a better judge runs now, so the source in the repository is one step newer than the WebAssembly file of the page.
First numbers on practice music (48 dances, not the final test): share of motion in time 0.57 with her own track and 0.18 with another track, own better in 48 of 48 dances, no fall. What is wrong with this network: the knees are almost
straight, the motion does not follow the strength of the music, she is not still enough in a stop (39 % of the normal speed) or in noise, and different styles look too much alike.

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

## How people dance: what was found

- Free dance of 70 people without dance training: 15 principal movements explain more than 95 % of the motion, among them body sway, twist, side bend, bounce, side displacement, head bob, hip swing and hand movements. Bounce is the one that goes
  at the pace of the beat; other movements go at 2 or 4 times the beat period. Source, found with PubMed: Bigand et al. 2024, "The geometry of interpersonal synchrony in human dance", https://doi.org/10.1016/j.cub.2024.05.055 .
- Knees that bend on the beat are the more stable way; knees that stretch on the beat go over to it at a fast beat. Sources, found with PubMed: Miura et al. 2011, https://doi.org/10.1016/j.humov.2010.08.006 ; Miyata et al. 2017,
  https://doi.org/10.1038/s41598-017-16151-5 . Skilled street dancers also use less co-contraction: Miura et al. 2013, https://doi.org/10.1123/mcj.17.1.18 .
- **No published size in centimetres or degrees was found for free dance.** The texts that could be read give normalised values only. The raw motion of Bigand et al. is public (https://doi.org/10.48557/UR2GBG), but this
  environment cannot open that server. With it, the sizes of 70 real dancers could be measured with the same program. Until then the wanted sizes below are a design choice, not a measurement of people.

Wanted size at full strength of the music (largest minus smallest): mass centre 5 cm up and down, 10 cm side to side, pelvis turn 18 degrees, chest twist 23 degrees, side bend 14 degrees, head nod 14 degrees, knees 14 degrees apart, hands 24 cm.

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

## Final test: pass rule

Written and pushed on 22 December 2026, before any run of the final test. No program has played music of families 8 to 12 to a practised network at that time.

Test: `danceexam3 <policy> 240 2 unheard <policy without the sense of the beat>`. 240 dances of 20 s, all twelve bodies, music of families 8 to 12, 20 % of the bars have a surprise (jump, stop, fill, quiet, loud). Then 30 dances to
noise. Each motion is measured against its own track and against a track that the dancer did not hear.

| number | rule | what must hold |
|---|---|---|
| 1 | She listens | The share of motion in time is larger with her own track than with the other track in 90 % of the dances, and 1.5 times larger on average |
| 2 | Timing | Turning points: mean error at most 40 ms, order at least 0.25, and at least 3 times the order against the other track |
| 3 | Energy | The speed follows the strength of the music with a correlation of 0.3 or more. In a stop (after 1.5 s) the speed is at most 25 %, in noise at most 35 % |
| 4 | Safety | Falls in at most 1 % of the dances, at most 1 step a minute |
| 5 | Variety | At least 4 kinds of motion (exponential of the entropy). Styles differ more than tracks do (ratio above 1) |
| 6 | New tempo | After a jump of the tempo, half of the dances are back in time in 3 s |
| 7 | Controls | Share in time and kinds of motion are both better than with reflexes only, the scripted bounce, and without the sense of the beat |
| 8 | Physics | Deepest overlap: 5 mm in the ground, 15 mm between her own parts |

**One change, made before any final run.** At first rule 3 used the hidden number of the generator that says how full the arrangement is. A check on practice music showed that this number is almost not in the sound (correlation 0.05 to 0.2
with what the ears give), so nobody can follow it. The strength is now the sound itself: level and onsets of the three bands over about one second. The limit of 0.3 did not change.

Order is the length of the mean arrow of all turning points on the circle of the half beat: 1 is all at the same place, 0 is no relation. The record gives each number, also when the rule fails.

## Rebuild the page

```sh
cd lucidleangoose/rummage
RUSTFLAGS="" cargo build --release --manifest-path dance-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/dance_page.wasm ../docs/studies/dance/dance.wasm   # then raise ?v= in dance.js
```

Programs: `pulse3` (ears and beat), `stand3` (the body with no network), `dance3` (practice), `danceexam3` (test). Checks of the page: `dance-page/live.cjs` (real sound), `dance-page/shot.cjs` (pictures).
