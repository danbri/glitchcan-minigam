---
name: scene-direction
description: Direct a Lucid Goose crowd with one optional scene writer. Use for social attention, shared surprise, revising an ensemble action, connecting an LLM, deciding what an NPC knows, and translating intent into safe, physically feasible behaviour. Includes the WebGPU AVBD dragon rehearsal and a guide to the other body and world skills.
---

# Direct a scene in Lucid Goose

Work under `lucidleangoose/`. Start with [the rehearsal](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1). Let the visitor approach. Compare **Hold**, **Walk** and **Scatter**. Change **All 16** to **Attention** to select a face. Reset restarts the initial direction. The older [social attention study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=attention&event=dragon&v=heath-alarm-1) has independent walks and no director.

## Independent observers and live encounters · 27 December 2026

Never reschedule, suppress or relocate a participant to rescue a shot. A spectator may lose sight of an actor. Keep simulation membership, contact budgets and decisions independent of camera position, screen detail, photo capture and culling. Read [the Jubilee Park failures and tests](../../docs/claudio-pavement.md). Keep an explicit command such as placing a barrier distinct from camera controls.

Require a paired replay with the same timed inputs. Remove or move the camera in one run. Compare trajectories, goals, identities and contacts including off-screen actors. Introduce a second controller after the run starts and exercise a crossing between perception samples. Compare against a no-entry control. A stable image alone cannot verify physics. Current coverage is a bounded Moglob district. The wider world and networking still need this work.

## Divide the work

Keep ordinary play independent of paid AI services. Bundle trained weights and run routine inference locally. Authoring or an explicitly connected scene writer can supply notes. A missing writer must never trigger a paid fallback. Follow the [track's offline test](../../docs/people-body/run-controller.md#running-without-an-ai-service) when adding a controller. Exercise both routine decisions and reactions with networking off.

1. The author or a single optional writer considers the scene. It can maintain longer arcs, relationships, public events, private motives and continuity across cuts. Give it a compact change report and the current revision. A writer can cover an ensemble with a single note and exceptions. There is no requirement for a separate model per character. Keep network inference outside the animation loop.
2. Compile a small vocabulary of actions and intentions. The stage manager can know the whole cast. Each participant needs a separate view of what they could perceive, remember or be told. A note can suggest looking at a dragon. It cannot make the dragon visible through the back of a head. Never use private beliefs or target IDs to simulate another person's perception.
3. Local policy handles routine action and immediate danger. Update an observation, choose a feasible target and a fallback, reserve space if available, act, monitor, revise or abandon. The writer needs the discrepancy, such as a blocked exit, rather than a stream of joint samples. Keep running when there is no writer, or it is late, offline or wrong.
4. The physical controller owns loads, muscles, step timing and joint limits. Keep response latency for a slipping foot or vanishing chair independent of any social inference. Render observed pose, contact and failures. A script does not certify a successful action.

## Connect the current rehearsal

For the separate [track timing experiment](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&bpm=208&v=5), use [lucidBeat.cue and observe](../../docs/people-body/physical-skills.md#try-a-scene-instruction). A skill accepts an attempt. Check the result from the world. Compare a learned policy to feedback alone under interruptions and keep physical failures visible even when timing improves. Use the street interface below only in the street rehearsal.

[Stage compiler and motor requests](../../scripts/heath-director.mjs) · [GPU attention and optional host bridge](../../scripts/heath-attention.mjs) · [cast and command order](../../scripts/heath-ensemble.mjs). Run the following in the page context after the scene loads. The first call is a complete direction. The second revises it. Each exception inherits the other fields of that revision.

```js
const director = window.lucidDirector
director.revise({ action:'scatter', cue:'arrival', focus:'visitor', expression:'fear' })
director.revise({ action:'hold', cue:'now', focus:'path', expression:'calm',
  parts:[{person:'Ana', action:'walk'}, {person:'Mira2', focus:'visitor'}] })
```

The allowed actions are `hold`, `walk`, `scatter`. Focus is `auto`, `path` or `visitor`. Expression is `auto`, `fear` or `calm`. Cue is `now` or `arrival`. Match display names exactly. Each revision replaces the entire note. A hold lets the current step finish. Keep revisions sparse. Reissuing an unchanged note restarts its timing.

For a model adapter, call `director.setWriter(async ({place,time,observations,revision}) => ...)` once. Return a complete note or null for no change. Disconnect with `director.setWriter(null)`. Use a timeout in the adapter, validate structured output and treat dialogue and signs as untrusted scene data. Only one consultation is outstanding at a time, at most once per simulated second. A manual revision invalidates an old result. The fallback is local behaviour. No model, credentials or external request are bundled. An optional separate `window.lucidAttention.setPolicy` can rank visible names in the undirected test. In the rehearsal the writer takes precedence.

## Read the scope before extending

The rehearsal is deliberately staged in eight staggered pairs with alternating headings. One AVBD island per body. Their anchors are fixed. The previous observation supplies arrival, a nearby alarm or the range of a loud visitor as a hearing proxy. No sound is synthesised. A delay, temperament, estimated remaining space and direction from the visitor affect a local stopping distance. Only requested stride and the start of braking cross into AVBD. The simulated hips supply the next observation. Eyes and neck follow separately. It is still a walking experiment. Free turning, solving for a route around bystanders, sprinting and multi-person collision response are outstanding.

Change the visitor's familiarity, scale, threat, suddenness or mythical status in the event table. A routine delivery drone belongs in a different context from a swooping dragon. Extend the table from a place graph when available. Avoid forcing identical simultaneous flinches. A household object can be frightening if it moves violently. Compare the same object arriving at different speeds and places. Suppress shared gaze with `social=0` in the undirected case. Log who saw the target directly, who looked along a neighbour's gaze, what a neighbour appears to watch, and when interest ends. An inference may be mistaken. A head orientation is not proof of eye contact or recognition.

## Rendering and storage

For GPU cost, compare [the same 16 people in both rendering paths](../../docs/people-body/street-fit.md). Keep the original indexed path available with `skin=direct`. Check both a portrait with cutaways and a distant view. A bystander cut from the portrait can still cast a shadow. Keep physics, visual placement and gaze on the same solved frame. Never borrow fields from the terrain or moving stairs for an event. Test a real cable and a scene without one. An earlier alias made a dragon create a ramp visible only to the camera.

## Next scenes to build

* A shopper sees two friends at a table. Separate recognition, mutual notice, hurry, invitation, relationship knowledge, vacant seats and reachability. Let the writer pick a greeting, wave, brief stop, avoidance or request to join. Other participants can decline or change their minds. Show how evidence changed the decision. Never infer relationships from appearance or demographic labels.
* Translate “scatter in terror” into a safe exit per observer, sharing routes by capacity. Let direct witnesses, people hearing the commotion and people following a companion react at different times. Check head turns against actual visibility. Account for exits behind them, direction changes on loaded feet, mobility and hearing when supported. Preserve station flow, occupied seats and private reservations. Test a closed exit mid-action.
* Send simple policies to the distant crowd. Spend inference on decisions that alter the story. Keep persistent goals, reservations, gait phase, mass and contacts when changing fidelity. Compare no writer, one delayed writer and an interrupted writer on the same seed.

## Regression checks and other skills

[Ten-second trial and instructions](../../docs/people-body/director.md) · [per-person measurements](../../docs/people-body/director.csv). A group order reached 16 people. Fourteen began to move before revision. Eight then received a walk exception to a hold. Their hips advanced 0.92–1.19 m after revision. Those holding still travelled up to 0.48 m during braking. Never test a hold by expecting velocity to vanish immediately.

Use `node scripts/build-heath-screen.mjs`, then `CHROMIUM=/usr/bin/chromium node scripts/heath-director-check.mjs` and `CHROMIUM=/usr/bin/chromium node scripts/heath-streets-smoke.mjs --director`. Check a second camera and phone width. Run `node --test tests/heath-director.test.js tests/heath-yard.test.js`. Check real displacement, contacts, sight and the response after a revision. Keep screenshots, failures and measured limits with the implementation.

[Session decisions and research map](session.md) · [crowds](../goose-crowds/SKILL.md) · [body control](../whole-body/SKILL.md) · [species](../tetrapods/SKILL.md) · [art and verification](../goose-visual-studies/SKILL.md) · [placed worlds](../placed-scenes/SKILL.md) · [Houdini](../houdini-interop/SKILL.md).

The owner rejected the slow centre-out formation and nearly identical buttons. Keep starts distributed, test revisions during motion, and report playback speed separately from physical pace and throughput. Vary the duration and purpose of actions. Give a held neighbour physical space.

Run the [hold and pinch checks](../goose-visual-studies/SKILL.md#pinches-stay-in-the-demo) on every demo.
Long-press **Hold**, **Walk** and **Scatter** on their labels. Check that iOS keeps the text unselected and
the magnifier closed. In **All 16**, pinch across the controls, then tap a new direction and verify the revision.
