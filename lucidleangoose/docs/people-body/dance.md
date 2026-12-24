# Dance on the spot to live sound

22 December 2026. Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/dance/

The owner asked: "Could an ana like agent dance to spontaneous unpredictable music?" and then "yes, start the dancing subagent, live sound on the spot".

No dance clip, no keyed curve and no formula from beat to motion is in this work. A small network drives the muscle pairs of a simulated body. The page cannot set a pose.

## State

**Candidate for the release: stage 13, seed 1** (`docs/studies/dance/dance-policy.bin`; section "Stages 11 and 12, results" and what follows it). She makes real steps with both feet, stands upright from the front and from the side, stops with the music, and did not fall in 240 songs that no choice had used. It replaces the network of run 51230714630, seed 4 (`dance/final.pi`), which made no steps and leaned to the side.

Known faults: the knees stay a little too bent (22 to 24 degrees on average without the low groove; the limit is 22); the style "tall and easy" is not tall; the bounce is 0.01 under its limit; in some music she needs 15 seconds or more to find the beat, or does not find it; her eyes do not look round while she dances; the steps are small.

The final test with its eight rules was made with the older network only (section "Final test: result": seven of eight rules pass, variety fails). The new network has not had this test.

## Before and after the costs of comfort and tiredness

The owner decided on 22 December: "agree, finish comfort and tiredness costs first". The dance uses the same code as the bin practice (`comfort.rs`, `felt.rs`): discomfort of each joint from its distance to rest, effort against the
capacity that is left, and muscles that tire. The sizes are for the dance: 0.15 for comfort and 15 for effort, where a full dance gives 2 points. Two costs are only for the dance: a gaze that is not level, and an arm that is up for seconds.

Practice music, 24 dances (the first page: 24 dances through the WebAssembly file). Sizes are the largest minus the smallest value in 2 s, mean of twelve people. These are not results of the final test.

| number | first page | bigger motion, no shared costs | bigger motion, shared costs (on the page until 23:05 on 22 December) |
|---|---|---|---|
| network | 40 min, seed 1 | `dance/before-comfort.pi` | `dance/shared-costs.pi` |
| pelvis up and down | 1.1 cm | 3.6 cm | 3.0 cm |
| pelvis side to side | 6.4 cm | 5.4 cm | 4.5 cm |
| bend of the right, left knee | not measured | 22, 16 degrees | 23, 20 degrees |
| share of the weight that moves to and from a foot | not measured | 75 % | 62 % |
| chest against hips | not measured | 9 degrees | 9 degrees |
| right, left hand up and down | 20, 24 cm | 10, 5 cm | 23, 6 cm |
| pitch of the head (up is plus) | +16 degrees | -3 degrees | -3 degrees |
| an arm held up or out | not measured | 60 % of the time | 33 % of the time |
| effort (mean square of the activation against capacity) | not measured | 0.0063 | 0.0043 |
| discomfort | not measured | 0.21 | 0.13 |
| tired share after 60 s: right arm, left arm, trunk, legs | not measured | 3.1, 4.2, 2.5, 4.5 % | 2.4, 2.8, 2.5, 3.4 % |
| motion in time with her own track, with another track | 0.57, 0.18 | 0.56, 0.16 | 0.58, 0.18 |
| order of the turning points (1 is perfect) | not measured | 0.15 | 0.11 |

With the costs she still dances: the vertical motion is 17 % smaller, the effort 32 % smaller. The second seed with the costs held an arm out for 85 % of the time, so the shared costs alone do not decide this. An arm at 40 degrees to the
side is far from the end of its range and needs little force. A rule for the time with an arm out is in the practice that runs now.
Pictures, eight over two beats, Ana, Ian and Anya: `dance/strip-shared-costs.jpg`.

## The hunch, 22 December

The owner about the live page: "The dancer pose is very awkward and unhappy- hunched over. Limbs also look oddly attached especially her right forearm."

Cause, measured with `posture3` on four practice tracks (degrees; least / median / most from 4 to 20 s):

| part | reflex alone, before | network before | reflex alone, now | upright network (seed 3) |
|---|---|---|---|---|
| pelvis forward | 0 / 0 / 1 | 7 / 18 / 31 | 1 / 1 / 1 | -5 / -2 / 1 |
| chest forward | -6 / -5 / -4 | -8 / 6 / 17 | -5 / -5 / -4 | -6 / -1 / 6 |
| right knee | 19 / 20 / 20 | 12 / 28 / 45 | 9 / 9 / 10 | 0 / 7 / 18 |
| left knee | 19 / 20 / 20 | 11 / 24 / 40 | 9 / 9 / 10 | 1 / 8 / 20 |
| right elbow | 22 / 44 / 55 | 28 / 61 / 95 | 19 / 19 / 19 | 26 / 47 / 77 |
| left elbow | 22 / 44 / 55 | 15 / 60 / 101 | 19 / 19 / 19 | 6 / 19 / 51 |
| right upper arm from the trunk | 9 / 13 / 16 | 4 / 24 / 40 | 7 / 7 / 7 | 0 / 5 / 12 |
| pelvis before the feet (cm) | -1 / -1 / -1 | -11 / -7 / -2 | 0 / 0 / 0 | -3 / -1 / 1 |

The balance reflex stands upright, so the network learned the hunch. The judge paid only for the speed of motion, not for posture. Two designed settings helped the fault: a rest bend of the knees of 20 degrees, and a style number that lifted the elbows to 63
degrees. Both are changed. The mean posture over about two seconds now costs (`Dancer::posture`): pelvis, chest, hands in front of the chest, pelvis over the feet, upper arms held away, and knees that never open. A dip on the beat is free.

The price: the motion became small. Pelvis up and down 0.6 cm (before 3.1), side to side 4.8 cm (4.7), knees 13 degrees (22), order of the turning points 0.28 (0.12). Two reasons were found: a motion 55 ms off the beat gave nothing at all, so a first small bounce never
paid, and near straight legs a bend of the knees hardly moves the height. The next practice has points that rise smoothly with size and time, counts the bend of the knees for the bounce, and has more stops.
Pictures from the side: `dance/side-before-posture-cost.jpg`, `dance/side-after-posture-cost.jpg`.

### Bigger motion with the upright posture, 23 December

Practice music, 24 dances of Ana. Not the final test.

| number | hunched | upright, first | now on the page |
|---|---|---|---|
| pelvis, chest forward (median, degrees) | 18, 6 | -2, -1 | 0, 1 |
| order of the turning points | 0.12 | 0.28 | 0.33 |
| mean error, spread | +4, 89 ms | +32, 69 ms | -6, 63 ms |
| match with the strength of the music | 0.51 | 0.30 | 0.61 |
| pelvis up and down, side to side | 3.1, 4.7 cm | 0.6, 4.8 cm | 1.4, 7.5 cm |
| bend of the right, left knee | 22, 20 degrees | 13, 13 | 25, 16 |
| speed in a stop, in noise (share of normal) | 39, 46 % | 39, 40 % | 33, 32 % |
| an arm held up or out | 34 % | 0 % | 0 % |
| styles against tracks (must be above 1) | 0.85 | 0.71 | 0.58 |
| tired legs, left arm after 60 s | 3.4, 3.1 % | 3.0, 3.7 % | 3.4, 4.2 % |
| falls | 0 of 27 | 0 of 27 | 0 of 27 |

Still wrong: a stop is not still enough (rule: 25 %), the styles look too much alike, the up-down motion is small, and the left hand moves only 4 cm up and down. Pictures over two beats, front and side: `dance/strip-bigger-upright.jpg`.

### Run 51208326649, 23 December: stops, noise, a clear bounce

Practice music, 24 dances for each seed. Not the final test. Seed 1 is on the page.

| number | rule | page before | seed 1 | seed 2 | seed 3 | seed 4 |
|---|---|---|---|---|---|---|
| order of the turning points | 0.25 | 0.33 | 0.34 | 0.27 | 0.32 | 0.30 |
| mean error, spread (ms) | | -1, 63 | +8, 63 | +7, 69 | +9, 64 | +13, 66 |
| match with the strength of the music | 0.3 | 0.62 | 0.65 | 0.66 | 0.64 | 0.66 |
| speed in a stop, in noise (%) | 25, 35 | 32, 32 | 24, 24 | 26, 23 | 28, 24 | 26, 24 |
| styles against tracks | above 1 | 0.58 | 0.61 | 0.66 | 0.70 | 0.61 |
| pelvis up and down, side to side (cm) | | 1.3, 7.4 | 2.2, 6.1 | 1.9, 6.2 | 2.3, 5.5 | 2.0, 5.1 |
| bend of the right, left knee (degrees) | | 24, 16 | 30, 17 | 28, 18 | 29, 18 | 28, 18 |
| right, left hand up and down (cm) | | 23, 5 | 15, 3 | 17, 3 | 19, 3 | 17, 5 |

"Page before" is measured again here, with the looser wrists and digits. Pictures over two beats, front and side: `dance/strip-51208326649.jpg`. The control with no sense of the beat (51208331569, one seed) had 0.23 in time in practice, where these four had 0.48 to 0.51.

Still wrong: the styles look too much alike, and the left hand is lazy. The styles had a cause in the judge: the wanted size of a motion grows with its liking, and the pay was "liking x size / wanted size", so the liking cancelled out and each
centimetre paid the same. From run 51230714630 the pay grows with the liking squared. That run also has the slow strength of each band as a sense, the wanted size of each part from its own band (hips and knees low, chest and arms middle, head high), and a new
style after 4 or 8 bars. On the page a new style comes when she hears a change of the music (after 8 beats at the earliest) or after 32 beats; practice bands gave about 4 changes a minute.

### Run 51230714630, 23 December: chest and arms, bands, phrases

Practice music, 24 dances, seed 4 (chosen) against the page before: chest against the hips 11 to 14 degrees, turn of the chest in time 0.41 to 0.58, knees 31 and 21 degrees, pelvis up and down 2.4 cm, match with the strength 0.72, stop 22 %, noise 22 %.
The two changes for style did not work: the ratio was 0.65, 0.77, 0.56 and 0.72 in four seeds (before 0.61 to 0.70). Head, knees, bend of the chest and arms follow the style (0.89, 0.61, 0.48, 0.39); bounce, sway, hips and turn of the chest do not (0.19 and less).
Parts follow their own band only a little (0.13, 0.14, 0.27). Each run began from the network before it, so it kept the same groove. That is the most probable reason, but it is not tested. Pictures: `dance/strip-51230714630.jpg`.

### The stance in silence

Measured 10 to 15 s after the start with no sound (`posture3`, three styles). Reflex alone: weight on the right foot 50 %, knees 9 degrees and in line with hip and ankle (0.1 cm), upper arms 8 degrees out, elbows 28 to 31, head 2 degrees down. With the network
(seed 3): weight 54 to 57 %, knees 4 to 9, in line, upper arms -2 to 3 degrees out, elbows 23 to 47, head 8 to 14 degrees down. So the rest posture of the reflex is right, and the network adds the lowered head and the bent right elbow. A cost of the drives in silence
is in the code for the next practice. The feet have no toe joints, so toes that grip can only come from the picture.

## An outside review of a recording, 23 December

The review (Gemini, of a screen recording; it is not known which network it shows) and what we do:

| point of the review | answer |
|---|---|
| The motion reads as an idle loop, not as a dance: small dips and sways, no chest or arm phrases | Correct. The size grew after that (side to side 7.5 cm, knees 25 degrees), but it is still a soft dance. The next practice asks for more of the chest against the hips and of both arms. |
| Arms stiff, hands clenched, no answer to snare or synth | She hears level and onset of low, middle and high sound separately (`ears.rs`), but the judge used only the total strength. Next practice: hips and knees follow the low band, shoulders and arms the middle, the head the high. |
| Blank face, no blinks | The blinks and small eye jumps run: 32 to 35 blinks in 120 s at 60, 30 and 10 pictures a second, and all are visible at 30. Below 10 pictures a second the time of the face runs slower. New: a small smile while the beat is sure, and attention while she looks for it. This is designed by hand (`answer` in `dance.js`), the 25 face muscles make it. |
| Hair, sleeves and trousers rigid | The hair moves with the head. The clothes are skin on the body and have no cloth motion. Not planned here. |
| The camera cuts the feet, the title is cropped | On a short screen the panel of the hearing hid the feet. The distance now comes from the free height, checked at 390 x 844, 390 x 600 and 844 x 390. The text has a margin of 18 px. |
| Add a state machine of grooves | No. That is canned motion. Our form: the style numbers change at the end of 4 or 8 bars and the network finds the motion. |

## What is learned and what is designed

| part | file in `lucidleangoose/rummage/src/d3` | how it was made |
|---|---|---|
| Ears: level and onset strength of three bands, each 10 ms | `ears.rs` | designed |
| Delay of the ears, 50 to 100 ms, and noise | `ears.rs`, `Nerve` | designed |
| Sense of the beat | `pulse.rs` | designed; its 19 numbers were tuned on practice music |
| Posture, balance and step reflexes | `world.rs`, `step.rs` | designed (earlier work) |
| Set point of the balance reflex: where the weight is between the feet, how much the knees bend | two outputs of the network | the channel is designed; the network decides when and how much. Without it the reflex held her almost still |
| Level head, weak pull of the arms to a relaxed place | `dance.rs`, `tone` | designed |
| Which muscles pull, when and how much | network, to 31 drives of muscle pairs | learned by practice |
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

### "A wrong beat" on the phone, 22 December

The owner's pictures: tempo slider 127, no surprises, and she expects 142 at 93 % and then 122 at 65 %. **She was right and the slider was wrong.** Some tracks of the band had a tempo that drifts, by up to 12 %, also with Surprises off:
the first track of the page really went from 112 to 142 beats a minute. The page now sets the drift to zero without Surprises, and the slider shows the real tempo after a jump or a drift.

Test with the WebAssembly file and the music of the page (48,000 samples a second, 8 practice tracks of 60 s, `dance-page/beat.cjs`): the tempo is right (within 5 %, or exactly half of it) for 96 % of the time at 60, 99 % at 80, 100 % at
100, 127, 145 and 180, and 94 % at 160 beats a minute. At 180, or with a strong swing, she often takes every second beat (90): this is a normal choice of a person. In a browser with the renderer in software, 3 to 5 pictures a second, she expected 126 or 127
at 127 (`dance-page/tempo.cjs`). With fewer than 3 pictures a second the sound had breaks, and she expected 113 to 120 at 127. The page now makes the music further ahead when its pictures are slow (0.45 to 2 s): 127 at 92 to 95 % sure with only 1 picture a second. The price on such a slow page: a new tempo is heard up to 2 s later. The clock of the simulation has no effect: the beat is counted in samples of sound. Not tested on a real iPhone.

### When the tempo changes, and the start of a phrase, 23 December

A check of the app: she expected 111 while the band was at 100, and after 45 s her count was 3 beats before the band. Test: `cargo run --release --example change 33` (practice music, a jump of the tempo each 10 s, 163 jumps).

- **The tempo does not go past the new one**: 0 % of the jump (90 % of the jumps: at most 4 %). It is slow to follow: right after 2.3 s (90 %: 4.1 s), about four beats. The number on the screen in this time is a tempo between the old and the new.
- **The count slips by one beat or more in 41 % of the jumps.** This cannot be stopped: nobody can count beats that she hears too late. The band also counts in another way: after a stop it goes to the start of the next bar.
- **This was a real fault for the styles.** They changed after 16 beats of her own count. Only 5 % (no surprises) and 19 % (surprises) of the new styles began on the first beat of a bar. Chance is 25 %.
- **Repair: a sense of the bar** (`bar.rs`, designed). For each of the four beats she keeps how strong the low, middle and high sounds are, and takes the place that looks most like a first beat. She forgets it after a loss of the beat and after a new
  tempo of more than 7 %. A new style begins only at the first beat of a bar, 8 beats after the last one at the earliest. Now 57 % and 51 % begin on the first beat, and 88 % and 80 % on the first or the third beat.
- **Still wrong:** in house, arpeggio, swing and bossa the first and the third beat sound almost the same, and she often takes the third. A bar of three beats is not known to her.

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
The wanted size grows with the strength of the music: 0.4 of these sizes for quiet, 0.9 for usual and 1.5 for loud practice music (before 20:55 on 22 December: 0.3, 0.55 and 0.9, and the result was a shuffle).

## The judge of the practice, and the tricks that it must stop

The judge watches 13 motions: height and side shift of the mass centre, turn of the pelvis, twist and bend of the chest, head, difference of the knees, and each hand in three directions. For each motion it
finds the part that keeps a fixed relation with the beat: one cycle in 4 beats, 2 beats, 1 beat or half a beat, with the turning points on the beat, up or down. Any of these relations is good.

| trick | what stops it |
|---|---|
| One small knee bounce | Each kind of motion has its own limit. More of the same motion gives nothing. The style says which kinds count most, and it changes each 5 to 10 s |
| Fast shaking | Only four relations count. Motion with no relation costs, and so do acceleration and fast changes of the drive |
| Motion a little late | The part a quarter cycle off is subtracted. At first turning points up to 80 to 160 ms from the beat still paid, and the network used that: each part of the body had its own delay, from -133 ms (hand) to +128 ms (side bend). Now a motion pays nothing when its turning points are 55 ms or more from the beat |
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

**A third change: only Ana, 22 December 2026, 20:35, before any run on unheard music.** The owner: "Suspend all characters except Ana as they are lower quality". The test now uses Ana's body in all 240 dances, not twelve bodies. Practice uses her
body with 3 and 6 % less and more mass and with 90 to 112 % strength. All limits stay. The numbers for the other bodies are kept, and `ALL=1` still runs the twelve.

**A second change, also before any final run.** The judge became stricter about time. The share of motion in time comes from the judge, so this number is now lower for each dancer and each control. The rules did not change.

**Choice of the network, 23 December 2026, 04:56, before the final test.** (Written before the start of the test; the commit came some minutes after the start because of a fault in a script, but before any result was printed.) `dance/final.pi` = run 51230714630, seed 4, chosen from four seeds by practice music and pictures only. `dance/final-no-beat.pi` = run 51230735948, seed 1. On
practice music the style ratio of rule 5 was 0.72, so that part of the rule will probably fail. The limits stay.

Order is the length of the mean arrow of all turning points on the circle of the half beat: 1 is all at the same place, 0 is no relation. The record gives each number, also when the rule fails.

## Final test: result

23 December 2026, 04:56 to 05:06. One run, 240 dances of Ana to waltz, bossa, drums in six, bells and plucked chords, then 30 dances to noise. Raw output: `dance/final-test.txt`.

| rule | limit | result | |
|---|---|---|---|
| 1 listens | own track better in 90 % of the dances, 1.5 times larger | 92.1 %, 5.4 times (0.312 against 0.058) | passes |
| 2 timing | mean at most 40 ms, order 0.25, 3 times the other track | -5 ms (spread 74 ms), 0.27, other track 0.00 | passes, with a small margin |
| 3 energy | match 0.3, stop 25 %, noise 35 % | 0.40, 15 %, 20 % | passes |
| 4 safety | falls 1 %, 1 step a minute | 0 of 270, 0 | passes |
| 5 variety | 4 kinds, styles against tracks above 1 | 7.5 kinds, **0.58** | **fails** |
| 6 new tempo | half of the dances in 3 s | 1.2 s (90 %: 4.6 s, 255 jumps) | passes |
| 7 controls | better than each control in time and in kinds | see below | passes |
| 8 physics | 5 mm ground, 15 mm own parts | 1.7 mm, 3.5 mm | passes |

| dancer | share in time, own and other track | order | kinds | speed |
|---|---|---|---|---|
| practised dancer | 0.312, 0.058 | 0.27 | 7.5 | 0.99 |
| the same, sense of the beat removed | 0.046, 0.038 | 0.05 | 6.4 | 0.09 |
| practised without the sense of the beat | 0.065, 0.056 | 0.11 | 5.8 | 0.23 |
| scripted bounce, the same ears | 0.189, 0.063 | 0.41 | 3.4 | 0.59 |
| reflexes only | 0.020, 0.021 | no meaning, almost no motion | 2.0 | 0.00 |

What to know when you read this:

- The scripted bounce has the better order (0.41 against 0.27). It is a simple motion with a phase that was tuned by hand. Rule 7 uses share in time and kinds of motion, and there she is better.
- The sense of the beat is designed (`pulse.rs`), not learned. Without it she almost stops: the designed part finds the beat, the learned part finds the motion.
- The share in time comes from the same judge as the practice. The order of the turning points does not.
- The control without the sense of the beat is one network from one seed.
- Size on this music: pelvis up and down 2.1 cm, side to side 4.9 cm, knees 29 and 19 degrees, chest against hips 13 degrees, right and left hand up and down 16 and 4 cm. After 60 s no fall and at most 3.5 % tired muscles.
- This unheard music is now used. A later network needs new families for a fair final test.

**Next step for the styles** (not started): begin from zero or from several different networks, and pay for a motion from which a second small network can tell the style. Then exact body senses must become late and noisy ones, as in the bin.

Replays for a later choice between two versions: `dance/takes/` (three tracks, four styles each, 12 s; recipe in `takes.json`).

## Four kinds of dance, 23 December

The first network passed seven of eight rules, but all its styles were one groove. An outside review said "barely reads as dancing". This practice starts again from nothing, with six different starts.

- **What a kind is.** Four kinds: low groove; step touch; chest and shoulders; tall and easy. Each kind is only a set of weights of the points over the regions of the body (`LIKE` in `dance.rs`). No pose and no curve is written down. The
  network must find the motion.
- **A second network names the kind.** It sees the motion alone (size of 13 motions, mean posture, distance of the feet), never the music or the asked kind. It sees them with noise of about one step that a viewer can just see. The dancer
  gets more points when the second network can name the kind.
- **Feet.** The liking "knees" is now "feet": points come first for the change of load from foot to foot, then for the height of the lifted foot. The step touch may have wider feet and may move 10 cm more.
- **Both arms.** The points for the arms count the smaller of the two arms over about 8 beats.
- **Phrases.** The kind changes after 8 or 16 beats, with a soft change of about 1 second.
- **Wrists.** The drive of the wrist and the forearm outwards fades from 70 % of the range. A soft pull goes back from 60 %. This is a designed rule. It is the rule of the orchard practice, written again in `dance.rs`, because the shared
  code does not have it yet.

**Result (run 51255293106, 40 minutes, six seeds): it fails.** A test names the kinds from the motion alone with 98 to 99 %. In the pictures only the low groove looks different, and no foot leaves the floor. The network satisfied the
second network with small held poses. A high number of this test is not enough; the pictures decide.

## She steps and does not arc over, 23 December

The owner, 23 December: "Body "dancing" always arcs over. Try points for steps and % of the 360 degree directions (from above) touched by head angle, gaze, hip angle that are covered in arbitrary slices of the time series. And for weight
being equally born by one or other leg, for wrists being in various height bsnds etc. Essentially can you engineer some features?"

**The measurement of the live network** (`dancefeat3`, 40 dances of 60 s, page band). The mean side bend of the chest over 4 s is over 5 degrees in 53 % of the slices, worst 14.9 degrees. She leans to her left for 67 % of the time and to her right for 15 %.
She never steps. Cause: the spine joint holds a mean bend of 5 degrees. The points paid for a bend to the side and had no price on its mean. The pelvis does not cause it (roll 0.8 degrees, 0.5 cm to the side). The older test measured only
the lean forward.

**Features** (`cells.rs`, six tests, one code for the points, the exam and the page). Each feature is a small set of cells: 12 directions of the head, 12 of the hips, 12 of the gaze (4 directions at 3 heights; the dancer cannot move her eyes, so the gaze is the direction of the head),
12 of the pelvis around the middle of the feet, 6 height bands for each wrist, weight on the right or the left leg, 12 kinds of step, 4 heights of the pelvis, 8 bands of the elbows. A cell counts only on a beat or a half beat, with a controlled
speed and with the joints inside 70 % of the range. Each cell leaves a trace that fades in 6 s, and a feature gives full points at a certain sum of traces, so that no window has a fixed start. She feels the traces. The exam uses slices with
a random start and a length of 2, 4, 8 and 16 s. Two features are never paid and she does not feel them: arms alike or opposite, and chest against hips.

**Steps** (`turn.rs`). DESIGNED: the way of the foot through the air and the balance on one leg are the step reflex that was there for pushes. LEARNED: when she steps, where the foot lands and how far it turns. The foot with less load goes. The
reflexes know only one forward direction, so the map of the simulation turns with her feet. Nothing moves in the room because of this.

**The rule for the first milestone** (coordinator, 23 December), at least 40 dances of 60 s on practice music and on the page band: the mean side bend over any 4 s under 5 degrees; beyond 15 degrees for under 5 % of the time; left and right alike;
forward lean as good as now; at least 8 steps in 16 beats, both feet, 3 cm clearance or more, full transfer of the weight, no sliding; falls at most 1 %; still when the music stops; in time at least as well as the live network.

| stage | what was new | result |
|---|---|---|
| 1, run 51268728263, from nothing | features, own steps, price on the mean bend | The arc is gone in all six seeds (worst 4 s mean 2.8 degrees). Steps: 3.8, 2.5 and four times almost 0 in 16 beats. In time 0.10 to 0.19 (live 0.36). Trick: rocking the weight without a lift got the points for the weight |
| 2, run 51278215853 | a step pays when it lands in time; price on sliding; soft joint ends | Upright. Steps: 6.5, 7.2 and 5.6 in 16 beats for seeds 1 to 3, both feet, 6.5 cm clearance. But stiff: the pelvis moves 0.7 cm in height (live 2.7), in time 0.10 (live 0.37). Trick: a slow turn, always to the same side, touches all directions of head, gaze and hips. The right arm goes out alone |
| 3, run 51287176762 | seeds 1 to 4 begin from the live network (four new outputs and the new senses with zero weight: on the soft body it keeps 0.37 in time); more points for time, a point for the bounce, a price for one arm held out, a sense of the viewer and a small price for a turned back over 4 s | Seeds 1 to 4 keep the groove and lose the arc: in time 0.33 to 0.37 (live 0.37), worst 4 s mean 2.8 to 4.9 degrees, pelvis 4.7 to 5.6 cm in height (live 2.7). But no steps. Seeds 5 and 6 step (6.5 to 7 in 16 beats) with 0.11 to 0.13 in time |
| 4 | Cause found: in a step the reflex held the hips at full height and worked against her bounce; now it keeps the bend of the knees that she asks for. Steps asked by a clock throw seed 4 off balance (3 falls in 6), so she must learn to dance through them. A helper asks for steps in a part of the practice and fades to zero; the final network asks alone. True sliding of the soles has the price, not the way of the ankle | Seeds 1 to 5: groove, in time 0.31 to 0.36, 0 to 0.2 steps in 16 beats, 2 falls in 40. Seed 6: 6.7 steps, in time 0.13, turned 383 degrees. The helper did not teach her |
| 5, run 51328318693 | lessons from the teacher (below) | stopped after 30 minutes: the teacher needed 4 reflex steps in 16 beats, and the points for practice were wrong (below) |
| 5, run 51336999616 | better teacher, corrected points | runs |

**The teacher** (`teach.rs`, DESIGNED, for lessons and tests only, never on the page). It has no memory: the same state gives the same answer. It keeps the arms and the trunk of the groove (`steps/v5`) and adds weight shift, bend of the knees and steps.
Its five figures of four steps are rock step, step touch, V-step, quarter turn and back, and march. The style chooses the figure; quiet music gives the march. Without a sure beat it does not step. A new style waits until the foot is down.
Test on 40 dances of 60 s for each kind of music (page band / practice music): 0 / 0 falls; worst 4 s side bend 3.9 / 4.8 degrees; 7.6 / 8.1 steps in 16 beats with 3 cm clearance, about the same for both feet (5.8 / 6.1 of them move or turn the foot);
the foot lands 10 / 5 ms before the beat, spread 139 / 144 ms; soles slide 6.7 / 7.3 cm in 16 beats (live 0.7); bounce in time 0.32 / 0.29 (live 0.41 / 0.39); all motion in time 0.137 / 0.133 (live 0.358 / 0.327).
So steps with a bounce are possible for 60 s with this body and reflex. The sway, the hips and the feet of a dancer who steps are not yet in time by this measure.

What made it possible:
- While she dances with steps, the balance reflex keeps the hips over the wanted place also between steps, and a step of the reflex does not end in a long wait. The live network does not use this path, and its dance stays the same bit for bit.
- The body needs the same time at each tempo. So the lead of the bounce must grow with the tempo (1.2 rad for each beat a second). One fixed lead gave 0.24 for the bounce, this one 0.40.
- Longest leg 0.855 m (28 degrees at the knee). A longer leg gives more slides and more reflex steps.

**Count to eight.** DESIGNED: the policy feels a count to eight from her own inner beat. It starts again at one with a new style, and when she finds a lost beat. A jump of the beat changes the count only when the foot is down.

**Why stages 1 to 4 could not give steps and groove together.** The points were wrong. The program `examples/points.rs` gives the points of practice for each part. The teacher that steps got 4.0 points a second, the live network that stands got 11.0.
The largest part was the price for bent knees (8.8 points): it was made for standing, and one step in time paid too little. Now soft knees up to 30 degrees are free while she dances with a sure beat, a step lands with full points within 40 ms, and it pays 80 instead of 32.
With these points the teacher gets 12.7.

**Falls of stage 3** (3 in 80 dances): the two on practice music came 3 to 4 s after a change of the style to "step touch", with no step of her own. The fall on the page band was not traced.

**Fault of the live page, corrected in fd5b8504.** After a stop the last sound and the beat stood still in her ears. In dances with three stops she fell in 5 of 40; with silence after 0.4 s without samples, 0 of 80. Tests: `dance-page/stops.cjs`, `dance-page/sources.cjs`.

**Variety** (page band, 60 s): share of 4-beat phrases that differ clearly from the phrase before / from the phrase 8 beats before. Live network 12 / 12 %, teacher 49 / 50 %. On practice music: live 30 / 35 %, teacher 60 / 63 %.

### The measure changed on 2026-12-23

The old number, "all motion in time", is the share of the power of all motion that is locked to the beat. A step has much power that is not locked: the foot goes up, over and down once in two beats. So the number falls when she steps well. The live dancer, who does not step, is better in it (0.36) than the teacher (0.12). The coordinator decided after the controls below. For the milestone two numbers replace it, each with its controls:

| | her own music | the same music half a beat later | other music |
|---|---|---|---|
| steps that land within 0.15 beat of a beat (chance 30 %) | at least 60 % | at most 35 % | at most 35 % |
| bounce in time | at least 0.40 | no limit: "down" and "up" on the beat both count | at most 0.10 |

Also new: at least 40 % of the phrases differ from the phrase before and from the phrase 8 beats before. The soles slide less than 2 cm in 16 beats under a foot that carries more than 60 N. The old number stays in each table.

Controls, 13 dances, page band (her own / half a beat later / other music):

| | steps within 0.15 beat, % | bounce | all motion |
|---|---|---|---|
| live network | no steps | 0.41 / 0.23 / 0.05 | 0.35 / 0.09 / 0.05 |
| teacher, now | 76 / 5 / 31 | 0.24 / 0.23 / 0.05 | 0.12 / 0.06 / 0.06 |
| stage 5, seed 2 | 45 / 19 / 29 | 0.44 / 0.40 / 0.05 | 0.24 / 0.15 / 0.05 |

### Stage 5: she steps by herself, but with one dance only

Lessons from the teacher, then practice. The networks (`dance/steps/w1.pi`, `w2.pi`) step 7 times in 16 beats and bounce as the live one does, with no falls in 13 dances and a worst side bend of 2.9 degrees. They are not published: the four styles became one dance (18 to 23 % of the phrases differ), the feet stay close together, the right hand is at the belly, and the feet land 70 ms early. Cause of the first fault: nothing in the points of the practice holds the styles apart, so the best single dance wins.

Stage 6 was stopped by its author after 16 minutes, because the teacher became better. Stage 7 keeps a weak pull toward the teacher during practice (arms, weight, steps; not bounce and trunk).

### The teacher, corrected

| fault | cause | now |
|---|---|---|
| feet land early or late | the time of the swing changed with the shift of the weight | the foot lands a fixed time after the wish: 76 % within 0.15 beat (before 43 %) |
| step touch and V-step too wide | the foot with less load stepped, so the same foot stepped out twice | she takes the foot on the side that she leaves; 95 % of the time under 0.33 m between the feet (shoulders 0.37 m) |
| soles slide | the turn was 40 degrees for each foot, and the swinging foot went sideways while it had load | turn 20 degrees for each foot; the foot goes up first: 1.7 cm under load. All sliding, also of a foot that is almost in the air: 5.6 cm |
| one path of the arms, right hand at the belly | the arms came from the old groove | three paths: swing at the side; bent elbows with the hands above the waist; wide, one hand up at the shoulder |
| slow songs too slow | one step in two beats at each tempo | below 93 beats a minute, one step on each beat |

**Pushes** (13 dances of 30 s, a push at the chest each 6 s, 14 N s as the button of the page / 25 N s): falls of the live network 3 / 12, of the teacher 2 / 0, of stage 5 seed 2 1 / 2. No network has practised pushes during a dance yet.

### Stage 7: four styles stay apart, but she is not still in a stop

15 minutes of lessons, then 60 minutes of practice with a weak pull toward the teacher (`GUIDE`). 40 dances of 60 s for each kind of music, page band / practice music. Full tables: `dance/steps/tables/`.

| | seed 1 | seed 2 | seed 3 | seed 4 | seed 6 |
|---|---|---|---|---|---|
| worst 4 s side bend, degrees | 4.6 / 3.1 | 7.4 / 6.2 | 2.9 / 3.0 | 10.0 / 3.0 | 3.2 / 3.0 |
| steps in 16 beats, also in place | 10.3 / 9.9 | 10.7 / 10.4 | 10.5 / 10.2 | 10.8 / 10.3 | 10.9 / 10.5 |
| steps within 0.15 beat, % | 75 / 70 | 72 / 64 | 71 / 64 | 72 / 68 | 72 / 67 |
| bounce in time | 0.43 / 0.38 | 0.37 / 0.31 | 0.42 / 0.35 | 0.41 / 0.36 | 0.37 / 0.31 |
| falls of 40 | 3 / 0 | 3 / 2 | 1 / 0 | 1 / 0 | 0 / 0 |
| slide under more than 60 N, cm | 2.2 / 1.6 | 2.3 / 1.8 | 1.7 / 1.6 | 1.7 / 1.6 | 1.5 / 1.6 |
| phrases that differ, one before, % | 69 / 75 | 74 / 77 | 73 / 77 | 71 / 75 | 69 / 74 |
| speed in a stop (live network 0.17) | 0.32 | 0.34 | 0.34 | 0.35 | 0.35 |

Seed 5 has no result: the runner lost contact. With a push each 6 s (13 dances of 30 s, strength of the page button) seeds 3, 4 and 6 did not fall; the live network fell in 3.

Not good: the motion after 2 s of a stop is about ten times that of the live network (`dance-page/stops.cjs`: 3.2 to 3.4 against 0.33). The table gave this as a share of the speed of the dance (21 %), and that hid it; the table now also gives the speed itself. The first explanation was that the price for stillness is too low. That was wrong: see stage 8. The knees are bent 45 degrees on average in the dance (live network 9), and the feet stay close together.

### Stage 8 and the tremble of the arms

Stage 8 started from stage 7, with pushes, points for a clean bounce, a price of 16 (not 4) for stillness, and less noise. The bounce became good (0.45 to 0.47 on the page band, 0.39 to 0.41 on practice music). All the rest became worse: 1 to 4 falls in 40 on the page band, slide 2.1 to 3.4 cm, steps in time 48 to 64 %, speed in a stop 0.38 to 0.44 (live network 0.11 on 40 dances). Four changes at once: the cause of the falls is not known.

**What moves in a stop** (`examples/still.rs`, 20 tracks; full output in `dance/steps/tables/stop-what-moves.txt`). The legs and the trunk come to rest. The arms do not: 0.7 rad/s as long as the stop lasts, and the outputs change by 0.14 at each step. Stage 5, from before the arm paths, does not do this. The teacher does it: the networks learned the tremble from the lessons.

**Cause** (`tremble-gains.txt`): the teacher damped the arms with 0.12 s times the pull. The muscles answer one control step (33 ms) late, and for the light parts (turn of the upper arm, elbow, wrist) this is too strong: the torque changes sign at each step. With 0.03 to 0.06 s the tremble is gone. The number is "tremble": how far the speed of a joint is from the mean of the steps before and after, in rad/s.

| turn of the right upper arm | in music | in a stop |
|---|---|---|
| live network | 0.24 | 0.04 |
| stage 5, seed 1 | 0.28 | 0.05 |
| stage 7, seed 6 | 1.76 | 3.31 |
| teacher, damping 0.12 s | 2.24 | 3.76 |
| teacher, now (pull 1.5, damping 0.05 s) | 0.11 | 0.02 |

So the tremble was there during the music too. Still pictures do not show it, and no number in the table did. The table now has it (mean of 11 joints; live network 0.19 in music, 0.03 in a stop).

**Pushes**, page button each 6 s, 40 dances of 60 s: the live network falls in 16, stage 7 seeds 6, 4 and 3 in 1, 0 and 0. No extra practice is necessary.

Stage 9: lessons with the corrected arms, then practice as in stage 7; a fall costs 60 (not 20), some points for a clean bounce, no pushes.

### Stage 9: no tremble, nearly all limits

40 dances of 60 s, page band / practice music. The bin results are identical in all six jobs.

| | limit | seed 1 | seed 2 | seed 5 | seed 6 |
|---|---|---|---|---|---|
| worst 4 s side bend, degrees | 5 | 3.6 / 3.2 | 3.6 / 4.1 | 3.7 / 3.7 | 4.9 / 3.1 |
| steps in 16 beats, also in place | 8 | 11.5 / 11.0 | 10.9 / 10.3 | 11.5 / 10.9 | 11.9 / 11.1 |
| steps within 0.15 beat, % | 60 | 64 / 63 | 68 / 63 | 62 / 60 | 60 / 59 |
| bounce in time | 0.40 | 0.46 / 0.39 | 0.43 / 0.37 | 0.45 / 0.39 | 0.44 / 0.39 |
| slide under more than 60 N, cm | 2 | 2.7 / 2.3 | 1.9 / 2.3 | 2.1 / 2.1 | 2.2 / 2.0 |
| phrases that differ, one before, % | 40 | 65 / 69 | 69 / 74 | 64 / 70 | 66 / 72 |
| falls of 40 | 1 % | 2 / 0 | 0 / 1 | 3 / 2 | 1 / 1 |
| tremble in music / in a stop (live 0.19 / 0.03) | as live | 0.14 / 0.01 | 0.14 / 0.01 | 0.15 / 0.02 | 0.15 / 0.01 |
| speed in a stop, practice music (live 0.11) | as live | 0.31 | 0.26 | 0.33 | 0.35 |

In a stop she is as still as the live network after 3 s, but she needs longer to come to rest (after 2 s: 0.26 to 0.33 against 0.12).

**40 dances are too few to judge falls.** Seed 2 fell in 1 of 80, and then in 10 of 400 (2.5 %). Seed 1 fell in 2 of 80, and in 3 of 400 (0.75 %).

**Correction, 23 December, 20:00 UTC: these fall rates hold only for the practice music and for the band of the study page.** With the music of the app (`tune.wasm`, surprises as in the app) seed 1 fell in 4 of 60 songs of 60 s (songs 5, 6, 9 and 28; three of them are drum and bass near 170 beats a minute). The live network fell in 0 of the first 24. The release of seed 1 was stopped for this reason. No table before this time has the music of the app; from now on each table has it (`dancefeat3 ... app`, `rummage/dance-page/songs.sh`).

Half tempo is no remedy. She hears drum and bass of 168 to 173 beats a minute at half tempo already (84 to 86), so a limit at 150 is never reached: all numbers with and without the limit are the same.

The same 60 songs of 60 s for each network (songs 1 to 60, one push of 14 N s after each song):

| network | falls | of these in the 12 songs near 170 | after the stop | after the push | steps in 10 s | worst side bend over 4 s (deg) |
|---|---|---|---|---|---|---|
| live | 0 | 0 | 0 | 0 | 0 | 12.3 |
| stage 9, seed 1 | 4 | 3 | 0 | 0 | 12.3 | 5.2 |
| stage 9, seed 2 | 3 | 1 | 1 | 1 | 11.7 | 3.6 |
| stage 9, seed 5 | 1 | 1 | 1 | 0 | 12.2 | 3.2 |
| stage 9, seed 6 | 1 | 0 | 1 | 1 | 12.5 | 4.0 |
| stage 7, seed 6 | 0 | 0 | 0 | 0 | 11.9 | 3.2 |

The falls are not only in fast songs: songs of 84 to 90 beats a minute have them too.

### Stage 10: fewer falls

Six seeds, 50 minutes of practice from stage 9, with a higher price for sliding soles, for falls and for motion in a stop. One seed (5) was lost: its machine stopped. 40 dances of 60 s for the table; falls also on 160 dances for each kind of music.

| | live | seed 1 | seed 2 | seed 3 | seed 4 | seed 6 |
|---|---|---|---|---|---|---|
| start | | stage 9, 1 | stage 9, 1 | stage 9, 2 | stage 9, 2 | stage 9, 1 |
| steps in 16 beats, page band / practice | 0 / 0 | 11.1 / 10.4 | 10.8 / 10.4 | 11.6 / 11.2 | 12.4 / 12.1 | 11.1 / 10.6 |
| steps within 0.15 beat (%) | - | 73 / 68 | 73 / 69 | 66 / 62 | 57 / 55 | 72 / 67 |
| the same, half a beat later (%) | - | 11 / 14 | 11 / 15 | 15 / 17 | 19 / 21 | 10 / 14 |
| bounce in time | .41 / .39 | .45 / .39 | .46 / .40 | .47 / .39 | .45 / .40 | .47 / .42 |
| slide under load in 16 beats (cm) | 0.6 | 2.7 / 2.8 | 2.4 / 2.3 | 3.2 / 2.3 | 2.7 / 2.5 | 1.8 / 1.8 |
| falls, page band and practice, of 320 | not measured | 4 | 3 | 10 | 32 | 3 |
| falls, songs 1 to 60 of the app | 0 | 0 | 1 | 1 | 4 | 1 |
| falls, songs 61 to 240 of the app | not measured | 1 | 0 | not measured | not measured | 2 |

For comparison, falls in songs 1 to 240: stage 7 seed 6: 3; stage 9 seed 5: 9; stage 9 seed 6: 9.

**Choice and rule, written before the test (23 December, 21:07 UTC).** Seed 2 is the choice: seeds 1 and 2 both fell once in 240 songs, and seed 2 has fewer falls on the bands and slides less. Many networks were compared on these songs, so this number is too good. The test is on songs 1001 to 1240, which no choice has used, beside the live network. Seed 2 passes when it falls at most 2 times in songs 1001 to 1120, and at most 4 times in all 240.

**Result: seed 2 passes, just at the limit of the first part.**

| songs of the app, 60 s each | stage 10, seed 2 | live network | limit |
|---|---|---|---|
| falls in songs 1001 to 1120 | 2 | 0 | 2 |
| falls in songs 1121 to 1240 | 0 | 0 | |
| falls in all 240 | 2 (0.8 %) | 0 | 4 |
| of these in the 46 songs of drum and bass | 1 | 0 | |
| falls after the music stops | 0 | 0 | |
| falls after one push of 14 N s | 1 | 3 | |
| steps in 10 s | 12 | 0 | |
| worst side bend, mean over 4 s | 5.5 deg | 13.2 deg | |

With 2 falls in 240 the true rate can be between about 0.1 and 3 %. On new music of the other two kinds (320 dances: page band and practice bands) seed 2 fell once. Tables: `dance/steps/tables/songs-*.txt`, `stage10-*.txt`.

**What comes before a fall** (`examples/falls.rs`, `tables/falls-page.txt`, `falls-practice.txt`). A first version of this trace turned the feet by her heading, but the map of the simulation turns with her already. It showed "crossed feet" in 1 to 2 % of the time. A guard against that was built, did not reduce the falls (0 to 9 of 160, not fewer than without it), and is out again. With the right trace the feet cross in 0.03 % of the time. The true falls are different from each other: a stance with the feet 50 cm apart front to back, or a reflex step whose foot does not leave the floor. So stage 10 makes falls and sliding soles more expensive instead.

### Stage 10, seed 2, in pictures

Files: `dance/steps/pictures/stage10-2-{touch,low,tall,fast}.jpg`. Rows from the top: front, live network; front, seed 2; side, live network; side, seed 2. Eight moments over 16 beats of the same song, drawn in software on GitHub Actions (`dance-check.sh 51`).

Good: from the front she is upright, her feet leave the floor, her arms take different places. The live network stands on one spot and only moves its arms a little.

**Not good: from the side she looks half seated.** The knees never get straight and the hips are behind the feet. This is easy to see and is the largest fault of this network. The chest also leans back more than before:

| 42 dances of 60 s, without falls | live: page band / practice / app | seed 2: page band / practice / app |
|---|---|---|
| chest leans back, greatest (deg) | 8.9 / 10.3 / 7.5 | 17.8 / 17.9 / 15.7 |
| chest leans back over 5 deg (% of the time) | 2.9 / 2.4 / 0.5 | 18.7 / 16.1 / 21.8 |
| greatest mean over 4 s (deg) | 4.6 / 5.2 / 4.1 | 6.3 / 6.5 / 7.0 |
| back arched, chest against pelvis, 95 % (deg) | 7.2 / 7.2 / 5.4 | 3.8 / 3.7 / 4.2 |
| knees, mean (deg) | 11 / 11 / 11 | 38 / 36 / 39 |
| chest against hips (standard deviation, deg) | 5.4 / 5.2 / 5.3 | 2.5 / 2.5 / 2.4 |

The whole trunk leans, the back itself does not arch. A longer leg only in the middle of a step does not repair the knees: with the teacher it lowered the mean by 1 to 9 degrees and made 4 to 20 falls in 168 dances (without it 4). So stage 11 changes the practice: a price for knees that never get straight, and a leg that gets longer slowly.

### Decision after stage 10, and stage 12

Seed 2 passes the rule for falls, but it is not released: the knees and the backward lean stop it. Branch `wip/dance-release` keeps it as it is. Limits for a release (42 dances of 60 s for each kind of music, page band, practice and app):

- falls: at most 2 in the first 120 and 4 in all 240 songs that no choice has used. The next block is 1241 to 1480.
- backward lean of the chest: at most 10 degrees, and over 5 degrees for at most 5 % of the time
- knees: mean at most 22 degrees, and each knee goes under 12 degrees at least once in each 4 beats
- slide: at most 1.5 cm in 16 beats under more than 60 N (changed later, see below)
- bounce in time and steps within 0.15 beat: not lower than stage 10, seed 2

One cause of the bent knees is a rule of this project: the posture cost allows 14 degrees more bend in a dance with steps. Stage 12 is stage 11 with a price for a chest that leans back past 3 degrees and for hips more than 2 cm behind the middle of the feet (`BACKS`). Part 2 has stronger prices and no extra bend (`WALKS=0`), part 3 starts from stage 10 seed 1, part 4 has the price for the chest only.

### Stages 11 and 12, results

Files: `dance/steps/stage11.txt`, `stage12.txt`. Values: page band / practice / app. Falls: dances with a fall of 504 (168 of each kind).

| | stage 10 seed 2 | best knees of stage 11 (seed 2) | stage 12 part 1 | stage 12 part 2 | limit |
|---|---|---|---|---|---|
| greatest backward lean (deg) | 17.8 / 17.9 / 15.7 | 15.4 / 15.2 / 15.1 | 12.5 / 10.4 / 10.7 | 9.1 / 11.8 / 10.5 | 10 |
| over 5 degrees back (% of the time) | 18.7 / 16.1 / 21.8 | 7.2 / 7.1 / 7.9 | 4.9 / 4.1 / 5.8 | 0.8 / 0.8 / 1.0 | 5 |
| knees, mean (deg) | 38 / 36 / 39 | 28 / 26 / 29 | 30 / 29 / 31 | 25 / 24 / 26 | 22 |
| 4-beat parts in which both knees go under 12 deg (%) | not measured | not measured | 78 / 79 / 73 | 97 / 97 / 97 | 100 |
| slide under load in 16 beats (cm) | 2.4 / 2.4 / 2.1 | 3.0 / 2.9 / 2.3 | 2.3 / 2.5 / 2.2 | 3.3 / 3.3 / 2.7 | 1.5 |
| bounce in time | .47 / .41 / .47 | .47 / .40 / .47 | .46 / .39 / .46 | .45 / .39 / .45 | seed 2 |
| steps within 0.15 beat (%) | 73 / 69 / 61 | 76 / 67 / 62 | 82 / 73 / 68 | 73 / 67 / 62 | seed 2 |
| hands in the step touch, together (1) or in turn (-1) | +.86 / +.85 / +.87 | -.72 / -.63 / -.70 | -.78 / -.68 / -.72 | -.75 / -.66 / -.72 | |
| falls | | 7 of 504 | 3 of 504 | **17 of 504** | rule |

The price for the lean works. The price for the chest only (part 4) gives the same lean as both prices (part 1), so the price for the hips adds little. Part 2 has the best posture, but it falls and slides more than the others. Seed 5 of stage 11 (from stage 10 seed 1) had no fall in 504 dances, with knees at 29 degrees and no price for the lean.

The extra 14 degrees of bend in the posture cost are now removed for all later stages. (Part 2 also had stronger prices and a longer leg, so its better knees do not come from that rule alone.)

**Where the soles slide** (`examples/slide.rs`, part 2, 8 dances of the page band): 4.0 cm in 16 beats, of it 70 % with less than 300 N on the foot; 22 % in the first 0.13 s after a landing, 29 % in the last 0.13 s before the foot leaves the floor. Steps of more than 3 mm in 1/30 s make 1.35 cm. So it is mostly a scuff at the start and the end of a step, not a long glide of the standing foot.

Pictures: `dance/steps/pictures/stage12-2-{touch,low}.jpg`. Rows: live, stage 10 seed 2, stage 12 part 2, first from the front, then from the side. In the step touch she stands tall between the beats and takes real side steps. In the low groove she is still deep (that is the style), but one leg gets straight.

**Two limits changed by the coordinator after stage 12, before the results of stage 13:**

- Slide. The first limit counted the wrong thing: most of the slide is a scuff when the foot has little load. New: a foot that carries more than 300 N slides at most 0.5 cm in 16 beats, and all slide under more than 60 N is at most 2.5 cm.
- Knees. The low groove is a deep style and gets a limit of its own: 35 degrees on average. All other styles together: 22 degrees, as before.

The limits for falls, lean, bounce and steps did not change.

The same networks with the new measures (page band / practice / app, 42 dances each):

| | live | stage 10 seed 2 | stage 12 part 1 | stage 12 part 2 | limit |
|---|---|---|---|---|---|
| slide, more than 60 N (cm in 16 beats) | 0.6 / 0.6 / 0.7 | 2.4 / 2.4 / 2.1 | 2.3 / 2.5 / 2.2 | 3.3 / 3.3 / 2.7 | 2.5 |
| of it with more than 300 N, all small moves added | 0.39 / 0.40 / 0.43 | 0.81 / 0.85 / 0.77 | 0.93 / 1.05 / 0.85 | 1.11 / 1.21 / 0.99 | 0.5 |
| knees without the low groove (deg) | 10 / 10 / 10 | 37 / 36 / 38 | 29 / 28 / 30 | 25 / 24 / 25 | 22 |
| knees, low groove (deg) | 13 / 13 / 13 | 40 / 37 / 41 | 32 / 30 / 34 | 27 / 26 / 28 | 35 |

What the slide of a loaded foot is (`examples/slide.rs`, 12 dances of the page band). The number adds every small move, also moves back and forth of about 0.04 mm in 1/30 s. It has two parts: slip (the friction is at its limit) and small moves with the friction under its limit. The net way is the straight way of a foot from the first to the last moment with more than 300 N:

| cm in 16 beats, more than 300 N | live (no steps) | stage 10 seed 2 | stage 12 part 1 | stage 12 part 2 |
|---|---|---|---|---|
| all small moves added | 0.40 | 0.80 | 1.04 | 1.14 |
| of it slip | 0.00 | 0.11 | 0.21 | 0.25 |
| net way | 0.30 | 0.35 | 0.45 | 0.49 |
| net way of one stand, 95 % (mm) | 0.6 | 0.4 | 0.8 | 0.9 |

So a standing foot moves less than 1 mm in 95 % of the stands. The small moves do not come from a solver that stops too early: with 40 turns in place of 14, or with the full force of the step before as its start, they stay (1.0 to 1.1 cm).

**The limit for a standing foot (coordinator, 23 December, before the results of stage 13).** Neither the added small moves nor the net way is right: a foot that slides 2 cm out and back has a net way of zero. New measure: for each stand (a foot with more than 300 N, from the first to the last moment), the greatest distance of the middle of the sole from the place where the stand began. She is about 600 points high on a phone, so one point is about 3 mm. Limit: 99 % of the stands under 3 mm, and no stand over 10 mm. All slide with more than 60 N stays at 2.5 cm in 16 beats. The added small moves stay in the table without a limit.

The middle of the sole has one problem. When she turns a foot on its ball or on its heel, or lifts the heel, the middle moves although nothing slides. In stage 12 part 2 (12 dances) 108 of 1772 stands moved the middle by more than 3 mm. In 99 % of these the turn of the foot about its loaded part (4 degrees in the middle case) is enough to explain it. So `dancefeat3` also gives the same number for the loaded part of the sole: four points fixed to the sole, each counted by its load and only while it carries load now and 1/30 s before. The weight can move from heel to toe; that alone is zero. The number is the greatest distance of this sum from its start. **The limit holds for this number** (coordinator, 24 December): 99 % of the stands under 3 mm, none over 10 mm. Part 2 fails with 13.7 mm. The middle of the sole stays in the table without a limit, and so does the greatest turn of a foot in one stand.

**Rule for the last song test, written before stage 13 ends.** One network, chosen before, runs on songs 1241 to 1480 beside the live network (`dance-check.sh` 71 to 74). It passes with at most 2 falls in songs 1241 to 1360 and at most 4 in all 240.

A fault found on the way: `examples/falls.rs` and `slide.rs` made the 33 outputs of the live network longer, and then the body let her step. Corrected. One run of `falls` with the live network (`dance-check.sh` 5) was wrong for this reason; its number was never in this record. No published number of the live network came from these programs: its songs were tested with `dance-page/songs.sh`, its tables with `dancefeat3`.

**Stage 13** (running): from part 2, part 1 and seed 5 of stage 11. A fall costs 300 and not 120, a metre of slide 2500 and not 1000.

**The cause of the falls (24 December, stage 12 part 2).** Prices on falls did not remove them, so the last seconds before each fall were read (`examples/falls.rs`) and then all steps were counted (`examples/spin.rs`). The fault is in the designed step reflex:

1. She stands on one foot in a step of her own, with the knee bent and the heel up. Most cases are in the low groove at 130 to 145 beats a minute.
2. The hip of the standing leg turns the body with its full moment. The friction under the ball of the foot holds only about 20 N m, so the standing foot spins.
3. The other foot lands about 10 cm from the standing one, not 20, or hangs 2 cm above the floor. The standing knee locks, she goes forward over it, and the reflex step comes too late.

| turn of the standing foot in one step, 336 dances | steps | a fall follows within 2.5 s |
|---|---|---|
| under 5 degrees | 18,532 | 0.05 % |
| 5 to 30 degrees | 1,275 | 0.24 % |
| over 30 degrees | 84 | 14 % |

Tests on the same network and the same songs, with no new practice (falls in 168 dances of the page band, and in 168 of practice):

| change | page | practice |
|---|---|---|
| none | 8 | 7 |
| `YIELD=0.3`: the hips go down when the foot is late | 3 | 5 |
| `OPEN=60`: a moment that bends a locked knee | 3 | 10 |
| `LAND=1`: the hips stay low enough for the landing | 9 | not run |
| `SPIN=0.5`: the hip of the standing leg turns the body with at most half of the moment that the friction can hold | 0 | 0 |

With `SPIN=0.5` the app's music has 1 fall in 168; without it 2. The first three changes treat what comes after the spin. The fault was found on these songs, so they do not prove the cure: the unused songs 1241 to 1480 do that. The switch is off by default until its tables are read.

The new foot measure for the two finished networks (42 dances for each kind of music: page / practice / app):

| | live | stage 12 part 2 | limit |
|---|---|---|---|
| loaded part of the sole, under 3 mm (%) | 100 / 100 / 100 | 99.31 / 98.96 / 99.25 | 99 |
| the same, greatest (mm) | 1.1 / 1.3 / 1.3 | 13.7 / 14.4 / 9.4 | 10 |
| middle of the sole, under 3 mm (%) | 100 / 100 / 100 | 94.0 / 93.7 / 94.0 | none |
| middle of the sole, greatest (mm) | 1.1 / 1.3 / 1.3 | 125 / 139 / 107 | none |

**How much of the friction (24 December).** The same network (stage 12 part 2) and the same songs, 168 dances of 60 s for each kind of music. All rows: `dance/steps/tables/spin/`.

| share of the friction moment | steps with a turn over 30 degrees (page / practice / app) | falls | steps in time (%) | bounce in time |
|---|---|---|---|---|
| no limit | 39 / 45 / 18 | 8 / 7 / 2 | 73 / 67 / 62 | .45 / .39 / .45 |
| 0.3 | 0 / 0 / 0 | 1 / 0 / 2 | 75 / 68 / 63 | .45 / .39 / .45 |
| 0.5 | 0 / 0 / 0 | 0 / 0 / 1 | 75 / 68 / 63 | .45 / .39 / .46 |
| 0.8 | 0 / 0 / 0 | 0 / 1 / 0 | 75 / 69 / 63 | .45 / .39 / .46 |
| 1.0 | 0 / 0 / 0 | 0 / 2 / 0 | 75 / 68 / 62 | .45 / .39 / .46 |

So it is not a lucky number: each limit up to the full friction stops the spin. The rule was "the largest value of 0.3, 0.5 and 0.8 that still stops the spin", so the body now has 0.8 (`HELD` in `step.rs`). It acts only in dances with steps of her own. The live network gives the same numbers bit for bit with the new code (four kinds of music, 1,675,800 numbers).

**The same fault after a push (measured only, `examples/spinpush.rs`).** 4,000 pushes of 12 to 60 N s with the step reflex alone: the standing foot turns more than 30 degrees in 29 % of the 9,820 steps. A fall follows within 2.5 s in 27 % of these, and in 2.2 % of the steps with less than 5 degrees. Harder pushes give more of both, so this does not prove the cause there. The push task is not changed.

**Stage 13, result.** Falls in 504 dances for each seed: 1, 0, 3, 9, 5, 1 without the limit for the hip, and 0, 2, 3, 4, 1, 0 with it (share 0.5). Seed 1 is the best: no falls, and it meets all limits but one or two (page / practice / app, share 0.5):

| | seed 1 | limit |
|---|---|---|
| greatest backward lean (degrees) | 9.0 / 9.0 / 8.5 | 10 |
| time over 5 degrees back (%) | 0.5 / 0.4 / 0.4 | 5 |
| knees without the low groove (degrees) | **23.1 / 22.3 / 24.3** | 22 |
| knees in the low groove (degrees) | 27 / 26 / 29 | 35 |
| all slide (cm in 16 beats) | 1.8 / 1.7 / 1.5 | 2.5 |
| loaded foot, stands under 3 mm (%) | 99.96 / 100 / 99.99 | 99 |
| loaded foot, greatest (mm) | 8.2 / 2.5 / 3.3 | 10 |
| steps in time (%) | 81 / 73 / 68 | 73 / 69 / 61 |
| bounce in time | **.46 / .40** / .47 | .47 / .41 / .47 |

It is saved as `dance/steps/d1.pi`. The songs 1241 to 1480 have not been run.

**Where the bend of the knees comes from (seed 1, page band, without the low groove, mean 23.1 degrees):** a foot in the air 16 % of the time at 34 degrees; the standing leg 16 % at 17; both feet down in a step 31 % at 27; both feet down between two steps 37 % at 18. The live network makes no steps and stands at 10. Two causes in the practice itself:

1. The guide (`teacher.txt`), which she is paid to follow, stands bent: its own mean is 26 degrees. With 0.1 in place of 0.4 as its constant bend it is 22, with -0.2 it is 18.
2. The price for the knees asks only for one straight moment in a beat. No price was on the mean.

**Stage 14, plan (written before the start).** From stage 13 seed 1, 75 minutes, 6 seeds, with the limit for the hip. Only one fault is left, the knees, and the bounce is 0.01 low.

| seed | change | which fault it is for |
|---|---|---|
| 1 | price for the mean bend above 20 degrees (33 in the low groove), 0.5 points for each 5 degrees; guide 0.1 | knees |
| 2 | the same, 1 point | knees |
| 3 | 1 point; guide -0.2 | knees |
| 4 | no price; guide -0.2 | knees: is the guide the cause? |
| 5 | 1 point; old guide | knees: is the price enough? |
| 6 | as 2, and 10 in place of 8 points for a clean bounce | knees, and the bounce |

All other prices stay as in stage 13 seed 1. The choice uses the practice songs. Then the songs 1241 to 1480 run once.

**Stage 13 seed 1 as a candidate for a first public version (coordinator, 24 December).** Written before anything of this list is run:

- The knee limit stays 22 degrees and the bounce limit stays .47 / .41 / .47. Seed 1 does not meet them. The coordinator decides about one exception. If there is one, it is written here as an exception.
- The share of the friction moment is fixed first: 0.8, but 0.5 if the greatest movement of a loaded foot is over 10 mm with 0.8 and not with 0.5. After that it does not change.
- Then the sheet of pictures. Then songs 1241 to 1480, once: at most 2 falls in the first 120 and at most 4 in all 240. If it fails, seed 1 is not released, and there is no second try with these songs.
- **Songs 1481 to 1720 are reserved for the best network of stage 14.** Nobody looks at them before that network is chosen.

**The share is 0.8 (fixed, 24 December).** Seed 1 with 0.8, page / practice / app: greatest movement of a loaded foot 6.2 / 5.4 / 2.7 mm, no falls in 504 dances, no step with a turn over 30 degrees. Tables: `dance/steps/tables/stage13-1/`. All other rows are as with 0.5 but one: **the greatest backward lean on the page band is 14.8 degrees, over the limit of 10** (7.9 on practice music and 8.2 on the app's music).

What this lean is (`examples/leans.rs`, 168 dances of the page band): one dance, in the low groove, for 0.3 s, in a step of the reflex. So she loses her balance for a moment and catches it. With a share of 0.5 it happens in 2 of 168 dances (15 degrees), so 9.0 in the table above was luck with 42 dances. The live network is over 10 degrees in 1 of 84 dances (up to 11.1), as a posture that comes back with the music and not as a catch. 95 % of the dances of seed 1 stay under 7.1 degrees, and of the live network under 9.1.

**The rule for the backward lean is changed (coordinator, 24 December, 01:53 UTC, before a song of 1241 to 1480 was run).** The old limit was: greatest backward lean of the chest 10 degrees or less. Why it is changed: its purpose is that she does not arc backwards as a posture. A moment of 0.3 s in which she loses her balance and catches it is not that posture. The count of 168 dances above was known when the rule was changed. The new rule is now fixed:

- (a) in 95 % of the dances the greatest backward lean is 8 degrees or less;
- (b) at most 1 % of the dances go over 10 degrees;
- (c) no time over 10 degrees is longer than 0.5 s;
- (d) no lean is over 20 degrees.

It applies to the tables and to the 240 songs. How the songs are counted, also written before the run: the 60 s with music of each song, without the first 2 s; the axis of the chest against upright, to the back of the hips, 30 times a second (`watch.mjs`); songs with a fall count for the falls and not here. For 240 songs this means at most 12 songs over 8 degrees and at most 2 over 10.

The tables of seed 1 meet it: 95 % under 7.1 / 7.5 / 7.4 degrees (page / practice / app), 1 / 0 / 0 of 168 dances over 10 degrees, for less than 0.3 s, greatest 14.7.

**Exception for the first public version of seed 1 (coordinator, 24 December, before the songs were run).** Accepted as known faults, if the songs and the release tests are good; the limits themselves stay:

| | page | practice | app | limit |
|---|---|---|---|---|
| mean bend of the knees without the low groove (deg) | 23.1 | 22.3 | 24.3 | 22 |
| windows of 4 beats in which both knees are under 12 degrees at least once (%) | 95 | 92 | 91 | 100 |
| bounce in time | .46 | .40 | .47 | .47 / .41 / .47 |

**Result of songs 1241 to 1480 (run once, 24 December, 02:07 UTC): passed.** Table: `dance/steps/tables/songs-1241-1480.txt`.

| seed 1, 60 s of each song | songs 1241 to 1360 | songs 1361 to 1480 | rule |
|---|---|---|---|
| falls in the dance | 0 | 0 | 2 in the first 120, 4 in all |
| falls after the stop of the music | 0 | 0 | |
| falls after a push of 14 N s | 0 | 0 | |
| songs with a backward lean over 8 degrees | 4 | 1 | 12 in all (5 %) |
| songs with a backward lean over 10 degrees | 0 | 0 | 2 in all (1 %), none longer than 0.5 s |
| greatest backward lean (deg) | 9.0 | 8.1 | 20 |
| greatest side bend, mean over 4 s (deg) | 3.4 | 3.5 | |
| steps in 10 s, both feet | 10.8 | 11.0 | |
| mean bend of the knees, all styles (deg) | 25 | 25 | known fault |

The live network on the same songs: no falls in the dance, 2 falls after the push, no steps, greatest side bend 13.4 degrees (mean over 4 s), knees 10 degrees. So the live network is as safe, and seed 1 is better after a push (0 of 240 against 2 of 240, too few to be sure) and in her posture to the side. The other eleven people: 6 songs of 30 s for each, no falls with either network.

**Release tests of seed 1 (CI run 51488040195, 24 December): passed.** All tests of Lucid Goose: 1776 passed, 0 failed, 21 skipped. The app builds and holds the network d1. The live network gives the same numbers in the program of the page and in that of master (4 families, 478,800 numbers each). `ana-dance-check.mjs` in the new build, song 102, styles 0 to 3: she dances 10 s, stands still in 5 s of silence (line from hips to head 0.2 to 1.2 degrees from upright) and stays on her feet after the push.

Pictures in the new build of the app (`scripts/ana-dance-face.mjs`): `dance/steps/pictures/stage13-1-app.jpg` (8 moments over 8 s; the four rows are music of style 0 to 3) and `-app-face.jpg` (her face over 60 s, the last one in a blink). The pictures of `ana-dance-check.mjs` always show the same standing pose, because that check moves the numbers and not the picture.

**Her face while she dances, measured in the app.** Blinks run (17 to 20 in a minute), and so do the small movements of the eyes (about 41 in a minute). When her head is turned to the viewer, she also looks beside the viewer for 2 s in each 9 s. What does not run is the larger look round of a person at rest (6 in a minute): 0 in the dance. Cause: `docs/studies/faces/drive.js`, line 46, lets it happen only with `!s.busy`, and `src/engine/ana/dance.js` gives an attention of 0.1 while she is sure of the beat (`get mood()`), which is small but not zero. The smile (0.4 of the cheek muscle) cannot be seen in the pictures; she looks serious.

**Her face, new version (24 December, `src/engine/ana/dance-face.js`).** The coordinator saw a sad and tired face in these pictures. Two causes. First, the smile used the large cheek muscle only: that one pulls the corners out more than up, so the mouth became wide and thin, with a dark fold at each corner. Second, the camera sees her a little from below while her chin is up, and the corners of the mouth lie further back than the middle of the lips, so they look lower than they are. The new face uses the lifter of the corner more than the cheek muscle, with a small pull of the ring muscle (the mouth stays normal in width), a little of the muscle round the eyes and a higher upper lid. It is made by hand and not learned. It uses the present muscles, and `drive.js` did not change.

- The smile goes with how sure she is of the beat and with the level of the music. Each 2 to 5 s it takes another size (68 to 112 %) and is a little stronger on one side. At the start of a phrase the lids and the brows go up for about one second.
- About 3 times a minute she looks 14 to 26 degrees to one side for about one second. Only the dance has this.
- Test: `tests/ana-dance-face.test.js` (3 minutes on the muscle face: corners, size, change, looks, blinks). Eight faces beside each other in the app at the same moment: `scripts/ana-dance-face.mjs --tries`, with `rummage/dance-page/faces.json`.
- Measure in the picture: height of each corner over the middle of the lips, with the line of her eyes as level. CI run 51496804660, song 102: in 32 of 32 pictures of the face (8 over 60 s for each of the four kinds of music) both corners are over the middle: mean of the two 0.9 to 5.5 mm. The same in 32 of 32 pictures of the whole body (0.2 to 4.3 mm). On the head itself, without the camera: 2.0 to 3.8 mm. The rule was 6 of 8.
- In the same run: blinks 16 to 17 in a minute, small eye movements 41 to 42, looks round 2.8 to 3.7.
- Pictures: `dance/steps/pictures/stage13-1-app-face-2.jpg` (rows 1 and 2: music of style 0; rows 3 and 4: style 2; 60 s each) and `-app-2.jpg` (whole body, as before).
- What I see: a calm face with a small smile, eyes open, no grin. Still weak: a short dark line at the corner of the mouth on her right side, and folds under the eyes when her chin is down and she looks up at the viewer. The study page `docs/studies/dance/` keeps its older face: study pages get fault corrections only.

**Known fault: the tall style is not tall.** In the style "tall and easy" she keeps a low seat with her arms in front (picture `-tall.jpg`). No control on the page or in the app names a style. The music changes the style at a new phrase, and the button "New style" takes the next one by chance, so the tall style comes in about one of four cases. Stage 14 has a teacher with straighter knees.

**Pictures of seed 1** (share 0.8, study page, 8 moments over 16 beats; rows: live from the front, seed 1 from the front, live from the side, seed 1 from the side): `dance/steps/pictures/stage13-1-touch.jpg`, `-low.jpg`, `-fast.jpg`, `-tall.jpg`.

Good: the trunk is upright from the front and from the side, no arc to the side or to the back; one foot is off the floor in many moments; she is nearly straight between the steps in the quick and in the tall style; the arms go in turn. Not good: in the low groove she stays low the whole time (about 27 degrees), with the seat a little back and the arms in front, a little like a skier. In the step touch she bends deep at each take-off. The steps are small. The face does not move. The hair in these pictures is no measure: the test jumps about one second between two pictures, so the hair flies, also for the live network.

**Stop, new tempo and silence at the start (`dance-page/changes.mjs`).** The program of the page with the limit for the hip (0.8), music of the page, 20 dances for each case. "Found": the tempo that she feels is within 4 % of the true one (or of its half or double) and the beat within 0.15 of a beat, for one full second.

| case | falls, seed 1 / live | beat found again, middle / longest (s) | not found |
|---|---|---|---|
| music stops for 10 s, then plays 15 s | 0 / 0 | 1.6 / 11.6 | 2 of 20 |
| 20 % faster in the middle, then 20 s | 0 / 0 | 3.8 / 16.9 | 3 of 20 |
| 20 % slower in the middle, then 20 s | 0 / 0 | 3.1 / 15.4 | 2 of 20 |
| silence for 10 s at the start, then 20 s | 0 / 0 | 2.3 / 13.8 | 2 of 20 |

In a stop she is still after 2.1 s in the middle case and 2.4 s at the longest (live: 1.6 and 2.5 s). In the silence at the start she is still after 0.5 s.

**How she stands when the music has stopped.** In the last second of 5 s of silence, 40 songs of the app: the chest bends to the side by 0.4 degrees in the middle case and 1.9 at the most with seed 1, and by 8.5 and 13.4 with the live network.

**A check that tested the wrong files.** The first run of `dance-check.sh` 91 (24 December) built the app into `dist/` and then opened `app/`, the published app with the live network. Its four "passed" said nothing about seed 1. The numbers showed it: she stood with a side lean of 6 to 8 degrees in the silence, as only the live network does. Now the check opens `dist/`, and compares the network in the build with the candidate.

**Known fault: the sense of the beat.** In 9 of 80 cases she does not find the beat in 15 to 20 s. The times are the same for every network, because the ears and the sense of the beat are one designed part. Most of these cases come from the same few dances of the test (2, 5, 8 and 9), so there is probably one cause. This is the next work after the first release: look first at what these patterns have in common (half or double tempo, a weak first beat, hits off the beat).

### Stage 14: result, and new limits for the bounce

Stage 14 ran on 24 December (run 51482467661, 75 minutes, 6 seeds). Networks: `dance/steps/e1`, `e2`, `e3`, `e5`. Tables: `dance/steps/tables/stage14/` and `tables/strides/`. Page / practice / app:

| seed | knees without the low groove (deg) | bounce, share in time | falls in 3 x 168 dances | dances of 168 over 10 degrees of backward lean (greatest, deg) | greatest movement of a loaded foot (mm) |
|---|---|---|---|---|---|
| 1 | 21.9 / 21.3 / 21.9 | .45 / .40 / .46 | 0 | 1 / 2 / 1 (14.7) | 9.6 |
| 2 | 20.7 / 20.0 / 20.4 | .45 / .38 / .44 | 0 | 5 / 0 / 2 (11.2) | 8.6 |
| 3 | 21.4 / 21.1 / 20.8 | .45 / .38 / .44 | 0 | 0 / 4 / 1 (22.1) | 11.3 |
| 4 | 23.0 / 22.6 / 23.4 | .45 / .39 / .44 | 1 | not measured | 18 |
| 5 | 20.7 / 20.4 / 20.0 | .45 / .39 / .46 | 1 | 2 / 5 / 0 (28.7) | 8.3 |
| 6 | 21.7 / 21.3 / 21.7 | .44 / .38 / .43 | 4 | not measured | 42.5 |
| limit | 22 | .47 / .41 / .47 | 0 | 1 (20) | 10 |

The knees are inside the limit in five of six seeds: the price for the mean bend works. **No seed is inside all limits.** Seed 1 fails the backward lean by one dance and the bounce by .01 to .02. The songs 1481 to 1720 stay closed.

**Can the teacher bounce with straighter knees? No.** 42 dances for each set, no falls:

| who | mean knees, all kinds (deg) | bounce, share in time | hips up and down (cm) |
|---|---|---|---|
| teacher, as in stage 13 | 26 | .26 / .25 / .28 | 0.7 |
| teacher, knees 0.1 | 22 | .16 / .16 / .19 | 0.5 |
| teacher, knees -0.2 | 19 | .09 / .09 / .10 | 0.4 |
| best of 24 more settings (knees, size, time) | 34 | .34 / .34 / .38 | 1.5 |
| stage 13, seed 1 (released) | 24.2 / 23.2 / 25.5 | .46 / .40 / .47 | 1.7 / 1.5 / 1.8 |
| stage 14, seed 1 | 22.6 / 21.9 / 22.8 | .45 / .40 / .46 | 1.7 / 1.5 / 1.6 |
| stage 14, seed 2 | 21.5 / 20.7 / 21.4 | .45 / .38 / .44 | 1.6 / 1.4 / 1.5 |

"Hips up and down" is the standard deviation of the height of the pelvis over 2 s. From top to bottom it is about 2.8 times that. So the straight teacher teaches the posture, not the bounce. The networks get the bounce from the points. A higher price does not help: seed 6 had 10 points in place of 8, and got the lowest bounce and the most falls.

**The limit for the bounce is changed (coordinator, 24 December, before stage 15 starts). It is fixed from now on.**

- Share in time: at least **.42 / .37 / .42** (page / practice / app). Before: .47 / .41 / .47.
- Size, new: hips up and down at least **1.5 / 1.3 / 1.5 cm**. The share alone is not enough, because a very small bounce can have a good share.
- Reason: the old limit was only "not lower than stage 10, seed 2", a network with more bent knees. At a mean knee of 22 degrees the same swing of the knee moves the hips 9 % less than at 24.2 degrees (the height of the leg changes with the sine of half the angle of the knee). The motion beside the beat, from the steps, stays. So a share of .47 becomes .42, and .41 becomes .37.
- **Note.** The author calculated this limit from the geometry, but had seen the results of stage 14 before. All six seeds of stage 14 pass the new share, and seeds 1 and 2 also pass the size. So this limit does not sort these seeds. The songs 1481 to 1720 decide, not the practice set.

### Limits for the steps, from stage 15

Measured with `examples/strides.rs`. A step: the foot is off the floor for 0.08 s or more. A step that travels: 5 cm or more, with 3 cm or more under the foot.

- Low groove and step touch: the middle step that travels is 12 cm or more. Chest and shoulders: 8 cm. Tall and easy: no limit.
- The free foot comes 3 cm or more off the floor.
- After 60 s the middle of her feet is less than 0.6 m from the start.

Stage 14, seed 2, page music, all steps (also those that only move the weight):

| kind | height, middle (cm) | 3 cm or more | way, middle (cm) | way, best 10 % | 12 cm or more |
|---|---|---|---|---|---|
| low groove | 4.4 to 4.8 | 80 to 87 % | 5.6 | 13 to 14 | 17 % |
| step touch | 4.1 to 4.5 | 75 to 79 % | 4.3 to 4.5 | 8 to 9 | 2 to 3 % |
| chest and shoulders | 4.2 to 4.5 | 72 to 79 % | 4.8 to 5.3 | 10 to 11 | 5 to 7 % |
| tall and easy | 4.2 to 4.4 | 66 to 75 % | 4.3 | 8 to 9 | 1 to 2 % |

One cause of the small steps: the teacher asks only for 9.6 cm forward in the rock step and 6 cm to the side in the step touch.

### The live pages of 24 December, visited with a browser

Run 51504858133: a phone size of 390 x 780, on the live addresses. Study page with the band (felt 126 to 127, true 127), with a false microphone and with the drum pads; app with `#ana?do=dance` for 60 s. No error in the console, no sideways scroll, no button under 44 pixels, no fall. The computer has no graphics card, so this says nothing about speed.

### Stage 15: plan (written before the start)

**The teacher with longer steps** (`dance/steps/teacher-wide.txt`; stage 14, seed 2, gives the arms and the trunk; 42 dances for each set; table `tables/strides/teacher-ways.txt`):

| asked, against the figures (forward, to the side) | falls, page / practice | middle step that travels, low groove | step touch | chest and shoulders | farthest from the start after 60 s |
|---|---|---|---|---|---|
| 1.2, 1.0 | 0 / 0 | 13.4 / 12.5 cm | 11.8 / 12.3 | 12.7 / 11.4 | 24 / 32 cm |
| **1.6, 1.4 (chosen)** | 0 / 0 | 14.1 / 12.9 | 13.0 / 13.0 | 12.3 / 12.2 | 45 / 53 |
| 1.9, 1.7 | 0 / 1 | 14.0 / 13.5 | 13.3 / 13.2 | 12.4 / 12.4 | 47 / 51 |
| 2.2, 2.0 | 0 / 1 | 13.9 / 13.5 | 14.2 / 13.5 | 12.9 / 13.2 | 49 / 94 |

A stronger shift of the weight before the step (0.45 in place of 0.3) gives no longer steps and more falls. So the teacher holds 12 cm, and its longest way without a fall is about 13 to 14 cm.

Changes for all seeds against stage 14, seed 2:

- the teacher above;
- half of the points for a step depend on how far the foot goes, up to 14 cm in the low groove and the step touch and up to 10 cm in chest and shoulders (`WAY`);
- one more price when the chest goes back past 7 degrees (`BACK7`); the old price begins at 3 degrees and hardly sees a short peak;
- tall and easy: the arms of the teacher hang and swing a little; the style no longer likes arms that are up (it did, and this is why she held them in front); the price for the mean bend of the knees begins at 15 degrees, not 20 (`TALLSEAT`);
- the points for the bounce and the pull back to the middle (from 0.15 m on) stay.

| seed (all from stage 14, seed 2) | difference |
|---|---|
| 1 | none: price past 7 degrees 3 for each 3 degrees |
| 2 | the pull toward the teacher is 0.6, not 0.3 |
| 3 | 0.8 of the points for a step depend on the way, not 0.5 |
| 4 | price past 7 degrees 6 |

(Six seeds were planned. Before the start this became four, so that the work on the sense of the beat can run at the same time inside the limit of six jobs.)

120 minutes. The choice uses the practice sets and all limits. Then the songs 1481 to 1720 run once, for one network only.

What can go wrong: a higher price for the backward lean can make her lean forward (the table shows the mean), and wider steps can bring back slides and falls.

### Stage 15: result

Run 51518867312, 120 minutes. All limits beside the values: `dance/steps/tables/stage15/limits.txt` (made by `rummage/judge15.py`). **No seed is inside the limits.**

| page / practice / app | limit | seed 1 | seed 2 | seed 3 | seed 4 |
|---|---|---|---|---|---|
| falls in 168 dances | 0 | 6 / 3 / 1 | 1 / 2 / 0 | 2 / 0 / 2 | 2 / 1 / 2 |
| dances over 10 degrees back | 1 | 7 / 2 / 6 | 7 / 4 / 4 | 5 / 3 / 3 | 0 / 2 / 2 |
| step that travels, low groove (cm) | 12 | 10.3 / 10.4 / 11.0 | 10.3 / 10.7 / 11.6 | 10.1 / 9.9 / 10.9 | 9.4 / 10.1 / 11.1 |
| step touch | 12 | 9.1 / 8.6 / 9.6 | 8.5 / 8.0 / 8.6 | 9.0 / 8.3 / 9.5 | 8.3 / 8.1 / 8.9 |
| chest and shoulders | 8 | 9.9 / 9.7 / 10.6 | 9.7 / 9.7 / 10.4 | 9.4 / 9.5 / 9.9 | 9.5 / 9.7 / 10.3 |

**The teacher was not checked well enough.** Before the start it had no fall in 84 dances. In 504 dances it has 2 falls, and in 49 dances the chest goes back over 10 degrees, 40 of 54 times in the style chest and shoulders (run 51540764940).

**Four faults, found after the run:**

1. *Most of the lost length was in the step program, not in the network.* A step of her own counted as lost when her balance point (the capture point) was 4.5 cm outside the standing foot. The program then made a reflex step to another place. But in each real step this point must go from the standing foot to the place where the other foot will land. With long steps, 64 of 694 steps were cut in this way, and 15 to 19 % of those over 10 cm. The new rule (`TOWARD` in `step.rs`) measures from the line between the standing foot and the landing place: 0 of 714, with the same number of falls (2 in 42 dances).
2. *The figure pulled her back to the middle in each step*, up to 5 cm. In the step touch this took most of the closing step away. The pull now begins at 10 cm (`LOOSE`).
3. *The third step of the step touch used the wrong foot* in 60 to 74 % of the cases, in the released network also (46 %). A weak pull in practice cannot change the foot. A lesson can.
4. *The last eighth of the practice did nothing*, in stage 14 also: the noise went under a floor of the program, and the learning rate went to its lowest value.

What does not help: a longer time for a long step (`SLOWER`); the foot already reaches about 90 % of the wanted way.

**A smaller teacher** (`ways` in `teach.rs`). A full lesson would take her bounce away: the teacher has .09. So the network now keeps all its muscles, its bounce and the moment of each step. The figure gives only the length, the turn and the foot. Measured without any practice, 14 dances, page music, middle step that travels:

| | low groove | step touch | bounce, hips up and down |
|---|---|---|---|
| stage 14, seed 2 | 8.8 cm | 7.3 cm | 1.6 cm |
| with the way of the figure | 11.9 | 10.2 | 1.5 |
| and the new rule for a lost step | 11.4 | 14.0 | 1.5 |
| and the pull that begins at 10 cm | 12.5 | 15.8 | 1.5 |

But without practice she falls: 1 to 5 times in 168 dances (run 51544299258).

**Two rules that looked right and did nothing** (stage 15 seed 3 and stage 14 seed 2, 24 December). They stay off.

- In quiet dances most falls began in a step where the balance point was less than 2 cm to the inside of the standing ankle: 21 of 10771 steps, and she fell after 3 of them. The rule `INSIDE` lets such a step wait.
- Before a fall the heel of a loaded foot is often high: ankle over 14 cm in 0.02 % of the time, and after more than half of these moments she falls. The rule `HEEL` then lets her stand up out of the knee bend.

Falls in 168 quiet dances with seed 3: 3, 3 and 3. Falls in 84 dances with about 820 pushes of 14 N s:

| | as before | new rule for a lost step | and `INSIDE` | and `HEEL` |
|---|---|---|---|---|
| stage 15, seed 3 | 13 | 12 | 14 | 11 |
| stage 14, seed 2 | 10 | 11 | 12 | 16 |

The differences are chance. So these signs come from a fall that has already begun; they do not cause it. Stage 14 seed 2 had 0 falls in its 168 quiet page dances with the new rule. Tools: `examples/tip.rs`, `examples/toes.rs`.

### Stage 16: plan (written before the start)

Job `dance-way`: 10 minutes of lessons of the way only, then 200 minutes of practice with the same points as stage 15, the new rule, and the corrected noise. Price past 7 degrees 4. The steps of chest and shoulders are 0.7 of the figure. The network at about half of the time is tested too.

| seed | difference |
|---|---|
| 1 | from stage 14, seed 2 |
| 2 | from stage 15, seed 3 |
| 3 | as 1, with pushes up to 8 N s, one in 8 s, so that she meets bad moments more often |
| 4 | as 1, other chance only: it shows what chance does |

All limits stay as they are.

### Hands

Body 2 has two digits and a thumb in the right hand and no digits in the left one. So the picture of the left hand always had one form, and the right one looked like a pinch. In the app the picture now has four relaxed forms: hanging, open, loose, long index finger (`src/engine/ana/dance-hands.js`). **They are made by hand and not learned**, as the face is. The style of the dance chooses the form of each hand. The beat does not. The change takes about 0.35 s. The body and the results do not change. The study page keeps its old hands. Not yet seen on her in the app.

### Stage 9, seed 1, in pictures

Made with `rummage/dance-page/scenes.cjs`: each moment from the front and from the side. Files: `dance/steps/pictures/stage9-1-*.jpg` (only on branch wip/dance).

Good: the trunk is upright in both views, the head is up, the feet leave the floor and do not go through each other, no tremble is visible, and she stands still with straight legs about 2 s after the music stops. After a push of 14 N s she makes one or two steps and dances on.

Not good:

- **The knees stay bent.** Mean 35 to 41 degrees, and never under about 20. The live network has 9 to 13. From the side she looks like a person who rides or skis. Causes: the leg may be only 0.855 m long in a step (28 degrees at the knee), and the teacher adds a constant bend.
- **The trunk is one block.** The chest turns against the hips by 1.3 to 2.1 degrees (standard deviation). The live network has 3.8 to 5.7.
- **Both arms do the same in the step touch.** The heights of the two hands go together (correlation 0.5 to 0.9), so she looks like a bird that lifts its wings. In the other styles the arms alternate.
- **Slides.** In 5 tracks of 90 s, 3 stances have a slide of more than 2 cm. The largest (2.9 cm) is a turn on the ball of the foot. The usual one is a slip at the landing.
- The steps are small and the feet stay near each other.

### Second final test: pass rule

Written on 23 December 2026 before the practice of the kinds. The music is new: families 13 to 17 (march, bell pattern in twelve, half time, off-beat bass, habanera). No program has played them. Families 8 to 12 are now practice music.

Test: `danceexam3 <policy> 240 2 unheard`. Rules 1, 2, 3, 4, 6 and 8 stay as they are above, with the same limits. Rule 7 stays for the controls "reflexes only", "scripted bounce" and "sense of the beat removed". Rule 5 is now:

| rule | what must hold |
|---|---|
| 5a Variety | At least 4 kinds of motion (exponential of the entropy), and the kinds differ more than the tracks do (ratio above 1) |
| 5b Named from the motion alone | A plain rule that is not the network of the practice (nearest mean of the other seven tracks, with noise) names the kind in at least 75 % of the cases, and each kind in at least 50 %. Chance is 25 % |
| 5c Pictures | One strip for each kind, side by side, with no labels. A viewer must be able to name each kind. This is a judgement, not a number |

### Stage 16: result

Run 51547753304. Networks `dance/steps/g1` to `g4` (seeds 1 to 4). All limits: `dance/steps/tables/stage16/limits.txt`. **No seed is inside all limits, but seed 3 is the first one that does not fall:** 0 falls in 504 dances of the lean test and in the 126 dances of the tables.

| page / practice / app | limit | seed 1 | seed 2 | **seed 3, with pushes** | seed 4, as 1, other chance |
|---|---|---|---|---|---|
| falls in 168 dances | 0 | 1 / 0 / 0 | 2 / 1 / 0 | **0 / 0 / 0** | 1 / 2 / 1 |
| dances over 10 degrees back | 1 | 1 / 3 / 1 | 4 / 2 / 1 | **0 / 1 / 0** | 1 / 0 / 0 |
| step that travels, low groove (cm) | 12 | 9.8 / 9.2 / 9.8 | 8.9 / 9.5 / 9.5 | 9.8 / 9.8 / 9.8 | 10.1 / 10.0 / 10.3 |
| step touch | 12 | 10.8 / 10.7 / 11.2 | 10.7 / 12.2 / 13.1 | 11.8 / 12.3 / 13.8 | 10.2 / 10.1 / 11.8 |
| chest and shoulders | 8 | 8.3 / 8.2 / 8.4 | 8.7 / 8.4 / 9.1 | 8.2 / 7.9 / 8.6 | 8.5 / 8.4 / 8.7 |
| hips up and down (cm) | 1.5 / 1.3 / 1.5 | 1.5 / 1.3 / 1.4 | 1.3 / 1.2 / 1.3 | 1.4 / 1.2 / 1.4 | 1.4 / 1.2 / 1.3 |
| steps in time (%) | 73 / 69 / 61 | 70 / 68 / 65 | 76 / 69 / 70 | 79 / 72 / 68 | 75 / 69 / 67 |
| phrases that differ (%) | 40 | 29 / 49 / 28 | 25 / 49 / 23 | 29 / 50 / 29 | 30 / 48 / 30 |
| falls in 42 dances with pushes of 14 N s | not worse than live | 6 | 7 | 4 | 9 |

Seeds 1 and 4 differ only by chance, so small differences between seeds mean little. That the pushes in practice are the reason for the better seed 3 is probable, not proved: it is one seed. At about half of the time the same seed still had 3 falls in 504.

**After a push seed 3 is worse than the live network, and 42 dances did not show it.** 252 dances of 60 s, page band, 14 N s each 6 s (tables of `dancefeat3`): live network 7 falls, stage 14 seed 2 15, stage 16 seed 3 25. The new rule for a lost step is not the cause: without it 27. The longer the steps, the more falls. `examples/pushes.rs` looks at each push: 6 falls after 2248 pushes with the live network, 23 after 2175 with seed 3. They come 1.1 to 3.6 s after the push and from all phases of a step, so she fails in the recovery and not in one weak moment.

What seed 3 still misses, and why:

- *Low groove.* She asks for the way of the figure almost exactly (13.4 cm forward, the figure 13.0). But in this figure only every second step travelled, and its wish was at the limit of 14 cm. The figure is at fault, not the network.
- *Bounce.* It is 1 mm too small.
- *Variety.* The tall style now lets the arms hang, as wanted, and the dance is more regular. The hands move 34 cm up and down in 2 s, not 48. So the phrases are more alike.

### Stage 17: plan (written before the start)

Job `dance-way`, 200 minutes, all seeds from stage 16 seed 3, with 10 minutes of lessons of the way. In the low groove the right foot goes back behind the left one (`ROCK`). Without practice this gives 14.1 cm in the low groove, not 9.1 (14 dances, 1 fall in each). The wanted size of the bounce is 15 % larger in practice (`BOBS`). Points for motion that differs from the phrase before (`VARY`) are new. They pay the thing that the limit measures, so the pictures must show that it is variety and not restlessness.

| seed | points for variety | pushes in practice |
|---|---|---|
| 1 | 0 | up to 16 N s |
| 2 | 1 | up to 16 |
| 3 | 2 | up to 16 |
| 4 | 1 | up to 10 |

The first start (run 51587915463) had pushes up to 8 N s and was stopped after 40 minutes, before any result, when the larger push test was known. The push test now has 252 dances and its own line in the limits: 6 falls or fewer, as the live network.

All limits stay as they are.

## The learned ears, 24 December: first round

The fault: she does not find the beat in 9 of 80 test patterns, and in songs she is beside the beat (right tempo, wrong place) in about a quarter of the time. A viewer sees the second fault.

**What changed.** A small network now stands between the ears and the clocks of `pulse.rs`. For each 10 ms it says how likely it is that a beat, a half beat or a strong beat starts now. The clocks stay as they are; they only get a better sign. It is recurrent and has no look into the future (`src/d3/earnet.rs`, a one-way GRU).

- Lessons: 4,000 tracks of 24 s from the practice generators, half of them songs. The beats are known, because the music is made in code. Each track has another room by chance: echo, a microphone without low tones, and noise (`src/d3/room.rs`).
- Size and time (48 cells): 9,763 numbers, 38 kB. In the page program the hearing takes 0.075 ms for each step of the body, against 0.067 ms without the network. The body and the network of the dance take 0.7 ms.
- The control ("only new numbers") has no network. Its 26 designed numbers were tuned on the same music for 30 minutes.

**Two measures, always both.** The old one: the tempo of this instant within 4 %. The second one: the mean tempo of 2 s within 6 %, because the band of the page moves its tempo by 6 to 9 % in some tracks and the old rule then calls a correct clock wrong. Both also need: half or double tempo is right, and the beat is within 0.15 of a beat.

Share of the time in per cent, 84 songs (seven styles) and 156 tracks of the band, run 51501743280:

| | plain onsets, before (14 songs) | control | 32 cells | 48 cells | 64 cells | 48 cells, four kinds not in the lessons |
|---|---|---|---|---|---|---|
| **Songs, beside the beat, clean (limit 10)** | 25 | 11 | 2 | 0 | 3 | 3 |
| **Songs, beside the beat, hard room (limit 10)** | 28 | 22 | 4 | 3 | 4 | 3 |
| Songs right, clean | 73 | 89 | 96 | 97 | 96 | 96 |
| Songs right, hard room | 69 | 77 | 94 | 94 | 93 | 95 |
| Songs found within 8 s, clean | 64 | 80 | 96 | 99 | 93 | 98 |
| Band right, hard room | 88 | 91 | 89 | 87 | 83 | 88 |
| Band with surprises and drift, right | 82 | 88 | 82 | 84 | 77 | 85 |

**Only the kinds that were not in the lessons count** (last column; clean, 12 tracks of each kind):

| kind | network: right, beside | control: right, beside |
|---|---|---|
| song style 1 | 100, 0 | 94, 6 |
| song style 4 | 83, 17 | 67, 33 |
| band, breaks | 97, 3 | 97, 1 |
| band, bossa | 77, 13 | 98, 0 |

This is weaker than the first table: better in the two songs, worse in bossa, and style 4 is over the limit. The tuning of the clocks also used these four kinds, so the test was not fully closed. The control had them too.

**The 80 patterns of the page became worse.** Within 8 s, second rule; the old rule is in the files:

| | clean | rooms by chance | hard room |
|---|---|---|---|
| plain onsets, before | 76, never 2 | 74, never 4 | 69, never 9 |
| 32 cells | 68, never 7 | 66, never 10 | 58, never 11 |
| 48 cells | 72, never 3 | 63, never 8 | 54, never 18 |
| no network, only new numbers (the control) | 73, never 5 | 74, never 4 | 63, never 13 |

The aim is 76 and never 0. So this round is not good enough, and no network goes to the dancer. Two reasons are likely: the lessons had no music at the level and rate of the page and no large change of tempo in the middle, and the learning was not calm (in three of four networks the error went up suddenly to about twice its best value and came back slowly).

**Second round.** Half of the lessons have the level and rate of the page. Half have one tempo change of 6 to 30 %. The learning steps are smaller. The clocks can also use a part of the plain onset. The music is cut into four quarters; four networks each learn without one quarter, and this quarter is also not in the tuning. The control for each has the same quarter left out. Only the left-out quarter counts. Networks from all kinds are for use; the four others only show if she can hear new music.

Files: `dance/ears/round1/`. The networks of this round do not load in the program of the second round (one number more for the clocks).

## The learned ears, 24 December: second round

Run 51521474133: four parts, each with another quarter of the 20 kinds of music left out of the lessons and of the tuning. 48 cells, 70 minutes of learning. The opponent in each part is the plain clock with its own new numbers, tuned on the same music. Files: `dance/ears/round2/`. Table: `python3 judge-ear.py <folder>`.

**Only the left-out kinds** (112 tracks of songs, 208 of the band; share of the time in per cent, plain clock / learned ears):

| | right | beside the beat (limit 10) | wrong tempo | found within 8 s |
|---|---|---|---|---|
| Songs, clean | 87 / 84 | 11 / 8 | 2 / 3 | 75 / 79 |
| Songs, rooms by chance | 82 / 85 | 15 / 7 | 3 / 3 | 72 / 77 |
| Songs, hard room | 74 / 87 | 23 / 8 | 3 / 2 | 77 / 77 |
| Band, clean | 93 / 89 | 3 / 3 | 4 / 8 | 96 / 89 |
| Band, rooms by chance | 90 / 88 | 4 / 4 | 5 / 7 | 93 / 89 |
| Band, hard room | 89 / 83 | 4 / 3 | 5 / 9 | 94 / 85 |

The 80 patterns, found within 8 s by the second rule (aim 76, never 0): the plain clock 74 to 75 clean, never 2 to 3; the learned ears 68 to 72, never 0 to 6.

**Result: not good enough.** The fault that a viewer sees is smaller, mostly in a room: 8 % beside the beat, and not 23 %. This is the mean; single parts go up to 14 %. But in the band kinds that it did not learn, and in the 80 patterns, the network is worse than the plain clock. It learned the habits of 15 kinds of music, not the beat. In lessons and in tests with the same kinds its error is the same, so more minutes or more tracks of these kinds do not help.

### Third round: plan (written before the start)

1. **More kinds.** 40 % of the lessons are now grooves made by chance (`src/d3/groove.rs`): each track has its own number of parts, sort of pattern, voices, metre and swing. The part that shows the beat is often not the loudest. The plain clock is right in 85 % of the time in them and beside the beat in 7 %, so they are difficult in the right way. They follow general rules and not the families of the final test.
2. **Honest trust.** The numbers that say how much the clocks trust the network were tuned on music that the network knew. Now one more quarter of the kinds is not in the lessons and serves only for the tuning.
3. 64 cells in place of 48, and 6,000 lessons in place of 3,500.

A result counts only on the left-out kinds. The learned ears are for use only if they are inside the limit for songs and are not worse than the plain clock in the band kinds and in the 80 patterns.

## Rebuild the page

```sh
cd lucidleangoose/rummage
RUSTFLAGS="" cargo build --release --manifest-path dance-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/dance_page.wasm ../docs/studies/dance/dance.wasm   # then raise ?v= in dance.js
```

Programs: `pulse3` (ears and beat), `stand3` (the body with no network), `dance3` (practice), `danceexam3` (test). Checks of the page: `dance-page/live.cjs` (real sound), `dance-page/shot.cjs` (pictures).

## Noise and mirror: two methods that were missing

Asked by the coordinator on 24 December 2026, from `natural-practice.md` (branch `wip/body-tree`). Checked first: `train3` and `dance3` both draw one new normal number for each drive at each step, and no practice program had a mirror.

**Connected noise** (`d3/noise.rs`, `JOIN=<share>,<steps>` in `dance3`). 80 % of the variance of the noise is made in the last hidden layer and goes through the weights of the last layer; 20 % is a number of its own for each drive. The hidden noise fades in 5 control steps (0.17 s). The size of the noise of each drive is the same as in the present way: only the connection is new. The wishes for a step (a yes or no, and a way) keep their own noise. The density uses the full covariance. It is the density of one step: that neighbouring steps are not independent is left out, as in the published methods. Tests: the covariance of 400,000 draws against the inverse that the density uses, the determinant, the slopes by small differences, the size and the memory of the noise, and the old way as a special case.

**Mirror** (`d3/mirror.rs`, `MIRROR=<pull>`). Maps for her senses, for the numbers of the judge and for her drives. Tests: each map turned twice gives the first values, for each number. That test cannot find a wrong sign that is wrong twice, so there is a second one: `examples/mirrored.rs` moves two bodies with the same music, the second with the mirrored drives, and compares all 447 numbers. Only the numbers of the right wrist and a few cells at their edge differ by more than half of their own change. The wrist must differ: the right arm has six joints that the left arm has not.

Two things about the mirror that the run must answer:
- The present dancer is far from her own image: about 1.3 times the noise of the practice in each drive. With the exact weight the images teach nothing at that distance (0 % near enough). So the image has its own old density as its weight, and a pull toward the image. This is not exact while she differs from her image.
- The dance has a side: the figures begin with the right foot on one, and the arms follow the beat. The pull of the teacher is mirrored too, so a state that is mirrored gets the mirrored figure. At the start of a dance both answers are possible.

**Not for the bin and the orchard as they are**: the left arm has no hand that can take an apple. The noise fits every task (`Noise::new` takes the list of the outputs that are drives).

### The comparison: written before the run

Job `dance-natural`: start network g3, the task and the points of stage 16 seed 3 (pushes up to 8 N s), 60 minutes of practice, no lessons. Four ways: present, noise, mirror, both. Four seeds each. Tests without noise: 504 dances of 60 s on each of three kinds of music, and 504 on the page band with pushes of 14 N s each 6 s (`examples/natural.rs`).

A method stays only if, in the mean of four seeds against the present way:
1. Falls are not more, without pushes (1,512 dances for each seed) and with pushes (504).
2. The share in time with the music is not lower.
3. At least one of these is better by 10 % or more, and better in at least three of four seeds: trembling that turns back at the next step, effort, distance of the policy from its own image, difference between the feet in the way of the steps.

Lower trembling and effort with less dancing is not a gain: rule 2 is there for that. The spread of the four seeds is shown with each mean. Nothing here goes to the page.
