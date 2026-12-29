# One performance: voice, lips, face and body together (2026-12-24)

Design note. **The first step is built (2026-12-24): [Ana speaks](ana-speaks-20261224.md).** The rest is not. It answers two questions of the owner (2026-12-24, 13:35 UTC): do the tricks for the muscle-driven
avatar help the voice, and can we make speech, lip movement, face and body language at the same time ("Feasible yet? A useful constraint
to plan around?"). [R] = read in the code or in a record of this repository. [I] = our judgement.

## Short answer

- **Lip movement from the voice: feasible now for the lips, with one gap (the jaw).** The voice network already moves the lips to make the
  sound. A page can read these values in place of a guess from the sound.
- **Face, breath and head movement in time with speech: feasible with rules** on one shared clock. Body language that fits the
  meaning is not solved: it needs a source of meaning and data of people who speak and move.
- **It is a useful constraint, if we take it as an interface and not as one large model** [I].

## What exists

| part | what it has | source |
|---|---|---|
| voice | each 10 ms: lip opening (`lipAp`, 0 to 3.2), lip length (`lipLen`), tongue tip and body, soft palate, strength and shape of the voice pulse, breath noise. It knows phones, pauses and pitch before it plays them. **No jaw**: the tube has only widths | outputs in `geckopeach/data/net-voices.bin`, `geckopeach/src/net-voice.js` [R] |
| face | an input `mouth { jaw, shut, open, round }` for speech; reflexes from breath, effort and gaze | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/studies/faces/drive.js [R] |
| tongue gym | a soft tongue on a jaw, taught by practice, says vowel, b d g, vowel; it already moves the face | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/studies/faces/tongue.js [R] |
| body | muscles with practice (arm and bin, dance) | `lucidleangoose/` [R] |

## The interface: one timeline, made before the sound

The text gives one plan. Voice, face and body read it; none of them guesses from another.

| track | from | read by |
|---|---|---|
| words, phones, pauses with times | voice timing | all |
| strong syllables, ends of phrases, question or statement | text and pitch model | voice, brows, head, hands |
| breath: in at a pause, out during speech | pauses and phrase length | voice, chest, shoulders, nostrils |
| effort and loudness | plan | voice source, neck, face |
| mood (a few slow values, for example calm to tense) | the writer or the scene | all |
| lips, jaw, tongue | voice network, jaw added | face, tongue gym |
| pulse of the vocal folds | voice only | voice |

Rules for this interface:
1. **Clock:** the audio clock leads. The picture follows the sound that is heard, with the delay of the loudspeaker included.
2. **Time ahead:** the voice has some seconds ready before it plays. A gesture starts before its word, so the body needs this time.
3. **Body to voice:** a run, a push or a lift takes breath. The body sends free breath and effort; the voice makes shorter phrases.
   Without this direction, a person who runs talks as if she sits.
4. **The body may refuse.** Balance has priority: a gesture is a wish and not a pose.
5. **Each part works alone.** The npm package has no face, and the face works with no voice.

## The first step, when the checkpoint is complete

A small test, no training: the voice gives its lip values with the audio clock, a rule adds the jaw from the vowel and the lip opening,
and one face of `lucidleangoose/` says ten sentences. Pass rule, written before: lips closed in each P, B and M that the voice closes;
picture and sound less than 40 ms apart on a phone; the owner looks and says if it fits. The sessions of the face and of the
body own their files, so this needs their agreement on the interface first.

Risk [I]: the network learned from sound only. It can make a correct sound with lips that look wrong, because many mouth shapes give
almost the same sound. If the test shows this, the cure is measured lip and jaw movement in the training. That also helps the voice,
because it removes wrong mouth shapes. A licence check comes before any such data.

## Which tricks for practice help the voice

| trick | for the voice | judgement [I] |
|---|---|---|
| smooth, connected noise | Its use for practice does not apply: we calculate the direction of each change through the physics and do not search by chance. The idea does: a natural voice varies slowly and in groups, ours is too even. We tested one form, "one slow state for a phrase", and dropped it: almost no such state is left in the data (`vary/README.md` A.2) | known, small |
| left and right mirror | A sentence has no mirror image | none |
| effort cost that rises with success | Fits: first correct sound, then the smallest movement of tongue, lips and jaw. It can remove strange mouth shapes, and a visible face needs that | good, test with the lips |
| style judge | We tried a judge network that learns to hear our voice as artificial: no gain for the SOUND. Not tried on rhythm and melody, which is the fault that the owner hears. It needs many speakers, or it copies one | best candidate for rhythm, after a better timing model |
| one base for all skills | We have it in part: one network for four speakers. For a performance, the common base is the timeline above | yes, as an interface |

RL is the correct tool for the body, because contact and balance have no simple derivative. For the voice it becomes useful when the
reward is the choice of people, for example between two melodies of one sentence.
