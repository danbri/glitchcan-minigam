# Ana falls well, and gets up again: the plan

24 December 2026. This is a plan. Nothing in it is practised yet. The rules for all species are in `many-bodies.md`, "Quality".

A fall is something that she does. She tries to catch herself with steps. When that fails she bends, turns, brings her arms to the ground first, keeps her
head up and lies down. Then she gets up by her own muscles.

## Today (measured)

1,000 pushes of 30 to 90 N s from any side, strength 80 to 120 %: 541 falls. Tool: `falls3`; the full table is `rummage/falls-today.txt`.

| | Today |
|---|---:|
| Head hits the ground | 99.8 % of the falls |
| Head hits it faster than 1.73 m/s | 22.6 % |
| Head is the first part on the ground (falls to the front) | 81 of 125 |
| A joint more than 1 degree past its range | 90 % (worst 40 degrees; most often wrist and neck) |
| Deeper than 3 mm in the ground | 100 % (worst 58 mm) |
| Deeper than 3 mm in herself | 64 % (worst 58 mm) |
| Force on the pelvis, median | 10,000 N: far too hard, because the model has no flesh there |

So the first work is on the body, not on practice. A learner uses each fault that it finds.

## What she must feel

Everything with the noise and the delay that her other senses have. No true state of the simulation.

- **Inner ear:** tilt and turning speed of the head. She has this.
- **Feet:** force at the eight points of the soles, so she feels that a foot slips or leaves the ground. She has this.
- **Touch on the whole body (new):** force on both hands, forearms, elbows, knees, shins, thighs, seat, back, shoulders and head. Today only the right hand has zones for the reach.
- **Joints and muscles:** angle, length, load, tiredness. She has these.
- **Pain (new places):** wrist, hip, knee and head hurt more with more force. This is a price in practice and an input for her.
- **Eyes:** the crude picture that she has. It is not needed for the first version.

## What counts as good

The final test is 1,000 falls that she has never practised: pushes from any side, a foot that is stopped (a trip), weak and tired muscles.

1. **She catches herself when she can.** Not fewer catches than today at each size of push.
2. **Head:** it hits faster than 1.73 m/s in fewer than 1 % of the falls. According to PubMed, young adults who fell back and let the head touch softly had 1.73 m/s, and 3.23 m/s
   when they did nothing against it (Choi and others 2017, [DOI 10.1016/j.clinbiomech.2017.08.007](https://doi.org/10.1016/j.clinbiomech.2017.08.007)). They fell on a thick mat. So this is a limit for how well she protects
   the head, not a limit for injury.
3. **Hands and hips share the fall.** According to PubMed, in young adults the wrist and the pelvis came down almost together, 38 ms apart on average, and they turned the trunk so that the side of the hip was not hit
   (Hsiao and Robinovitch 1998, [DOI 10.1016/s0021-9290(97)00114-0](https://doi.org/10.1016/s0021-9290(97)00114-0)). This is a check at the end, not a lesson: no recorded movement goes into practice.
   A limit in newtons for wrist and hip is still open. I have not yet read a source with the number, and I do not set one before I have.
4. **Never slack.** Her muscles hold tone during the whole fall and on the ground.
5. **The end:** she lies still, no arm or leg under the trunk, no joint beyond 80 % of its range, in a pose from which she can get up.
6. **A person looks at 20 falls** from the test, chosen by number before the test.

## What must never happen

- A joint more than 1 degree past its range. The range of a joint depends on its neighbours (shoulder with the turn of the arm, hip with the knee), and the joint gets stiff before the end. Each such number for the shoulder and
  the hip has a named source, or this record says that it is a choice. A number without a source is never called anatomy.
- A bone or the skull deeper than 3 mm in the ground or in another part. Flesh (seat, thigh, back, heel of the hand) may be pressed flat, by no more than its thickness, and the picture shows it flat.
- Hands, fingers or hair through the ground. The hair is a separate part of the model, so its strands need the height of the ground and of her own shoulders. Test: on the back, on the side and on the front, no strand deeper than 3 mm.
- "All muscles off". The button "Muscles off" becomes "Faint", with a low tone.
- A hidden force, a support, or a pose that is set. If the program sees a pose outside of these limits, it stops at the last good picture and writes the fault. A visitor
  must not see a frozen figure: "Stand up" works after such a stop too (test: stop her on purpose, press the button, she stands and moves).

## The foot that spins

In the catching steps after a push the standing foot turns by more than 30 degrees in 26 to 31 % of the steps. The cause is known from the dance: with the heel up the friction of the ball of the foot holds little, and the
hip turns the body with more. The limit that corrected the dance (`twist_held` in `step.rs`) works only in the dance. A test with the limit in all steps (`CATCH=1`, the same 400 pushes):

| | Foot turns over 30 degrees | Falls of 400 | Still up after 60 N s, of 60 |
|---|---:|---:|---:|
| Today | 30.5 % | 33 | 17 |
| Limit at 0.8 of the friction | 12.1 % | 25 | 22 |
| Limit at 1.0 of the friction | 12.9 % | 21 | 26 |

The limit at 1.0 is now a part of the body versions 2 and 3 ("firm feet"), together with a correction of the ground contact: the friction of the last step was kept at 95 %, so both feet crept inward by 0.4 degrees in each 10 s of quiet
standing, against the hip that pulled them out. With the full friction kept they do not creep (0.00 degrees in 5 minutes; before 2.6). This is a fault of the solver and not of her body: with 100 passes in place of 14 the old contact does
not creep either. The network of the orchard wins the same on this body without new practice (`rummage/orchard/firm/`).

It helps, but 12 % is still too much. The goal is fewer than 2 % of the steps. The likely rest is the turning push of the leg that swings; this is a guess and must be checked. The option is off, so nothing on the pages changes.

## Order of work

1. **Body** (no practice). The body is shared by all skills. So each change is a new version of the body, with its number in the file of the network, as with the soft ends (`d3/body.rs`). A skill keeps its version until its own
   tests pass on the new one, and nothing on the live page changes before that. The work: the limits of the joints, flesh at the seat, thighs, back and hands, overlaps, touch on the whole body, the foot that spins, "Faint". Then the networks for bin, dance and orchard run their tests again
   on this body. If one of them gets worse, that skill keeps the old body until it is practised again.
2. **Falling:** the teacher is today's designed reflex, corrected by step 1. She copies it first and then practises with prices for the head, the wrists, the hips, pain and joints near their end.
3. **Getting up:** practice starts near the end of the way (one foot down, one knee), then on hands and knees, then on the side, then from the poses in which her own falls end. Test: 200 falls from any side; she stands within 15 s in 95 %.
4. **Later:** the armchair. All contacts are general shapes with a hard or a soft surface, so a chair needs no new method.

## Time

One processor core works out about 60 seconds of falling in one second (measured: 60 trials of up to 6.5 s in 5.8 s). With her senses and her network this will be slower; the orchard practice ran at a fraction of that speed.
So the numbers for CI are estimates:

| | CI runs of up to 330 minutes, 3 seeds |
|---|---|
| Body | none; checks only, about 1 hour for the three networks |
| Falling | 2 to 4 runs |
| Getting up | 3 to 5 runs, one for each start of the way |

It can fail in two ways that I expect: she learns to stay stiff and hit hard because a stiff body has fewer joint faults, or she never finds the way from the back to the side. The prices and the starts part-way are there for this.
