# Allocation in the shared anatomy solver · 16 December 2026

The [Canary Wharf sample](docklands-uploads-20261216.md#integrated-release-with-six-cells) put 4,174 KiB
per frame in `anatomy.js`, or 60% of all sampled allocations. Check the motor, solver and chain loads on
the same actors before making any change to contact, strength or rate.

## Change

At de69045 the limb hinges, abduction joints and two head joints use one object layout. Each joint starts
with numeric fields for the drive, motor, external loads and contact solver. An absent angle stays NaN.
The limbs also start with slots for the scratch vectors and contact data. The large arrays still allocate
on first use. The time step, muscle equations, force limits, contact order and iterations stay the same.

On Node 24, the old hinge, abduction and head records had different V8 maps. Additional drive and contact
fields were added after construction. Limb objects could end up with dictionary properties. A trial with
only the limb layout changed barely moved the walking heap delta. The common joint layout gave most of
the reduction. This identifies the effect of record layout. The sampler does not identify an individual
boxed value. Replacing the cross product in `chainLoads` with scalar math had no useful effect and was
discarded.

## Reproduce

Use two separate checkouts. The baseline is e6c6cd8. Copy the benchmark from de69045 to the same path
in the baseline. For this comparison both runs used the same source tree at e6c6cd8, with only
`src/engine/characters/anatomy.js` switched between the two revisions. From `lucidleangoose/` run
each command in its own process. Repeat the first loop three times.

```sh
for actor in person fox mixed
do
  node scripts/anatomy-allocation.mjs "$actor"
done
for actor in person fox mixed
do
  node scripts/anatomy-allocation.mjs "$actor" --profile
done
```

Node v24.22.3, 60 Hz, 500 warm-up steps and 500 measured frames. The walker uses body seed 11 and
age 35 at its preferred pace on level ground. The fox uses the first actor of the duel with body seed 1.
Its body steps while the duel driver stays fixed. Mixed runs both in the same process. All runs include
each actor's usual update and the walker pose planner when present. There is no drawing.

| Actors | Median heap change per frame, B | Sample in anatomy per frame, B | Median update, ms |
| --- | ---: | ---: | ---: |
| Walking adult | 224,152 → 56,824 | 210,595 → 44,915 | 0.4104 → 0.1228 |
| Fox | 321,104 → 133,352 | 292,219 → 105,904 | 0.8287 → 0.3989 |
| Both | 713,336 → 339,336 | 674,168 → 303,423 | 1.5703 → 0.6542 |

The heap and time columns use the median of three run medians. Heap change is the difference in
`process.memoryUsage().heapUsed` before and after each update. A collection can make it negative.
Timing and the heap query also have a cost. The anatomy column is a separate Inspector run with a
4,096-byte sampling interval, including collected objects. It sums self bytes attributed to functions
in `anatomy.js`. The machine ran other tests concurrently. Use these times only as a local check.

| Function | Walker sample, B/frame | Mixed sample, B/frame |
| --- | ---: | ---: |
| motor | 108,190 → 9,218 | 232,976 → 44,126 |
| solvedSubstep | 44,565 → 11,433 | 162,296 → 57,999 |
| chainLoads | 10,416 → 10,334 | 65,664 → 64,860 |

The `chainLoads` sample was effectively unchanged. The mixed run still costs more than the sum of
the separate processes. Check the [eight-frame city profile](street-budget-20261216.md#integrated-release-check)
with all six map cells after integration. Keep the live actor count with the profile. A faster actor
can let the governor use more actors at near detail. Node measurements alone cannot predict the city
allocation or headset rate.

## Motion check

All four runs for each revision gave the same SHA-256 for every variant. This covers the binary values
on **all 500 measured frames** of the planner's final pose, trunk, angles, joint rates, inertia, torques,
limb phase, end points, contacts, forces, activation and excitation. The hash is computed outside the
measured interval. Compare the two revisions on the same platform and Node version.

| Actors | SHA-256 |
| --- | --- |
| Walking adult | `2dc521e91f8e5ddd5ce3e5dc52e2fd71d409e5ddd00cb10c0db1e1a232b38f58` |
| Fox | `fb81c9ffa6d522f9fae2f7e0f1dbf667a2a112c67d8b7a4ac324a93a29a7894e` |
| Both | `a86e65b91487b6db7a955510bbf5fb499c9911807af78571a41bf0c58c6d93d5` |

All 60 tests in this set passed. This includes the friction cone, the fast walks, turning, the climbing
loris and two 120-second rooftop simulations.

```sh
node --test --test-isolation=none tests/{person-body,people-stance,ground-contact,fox-body,fox-feet,fox-strength,fox-pack-anatomy,loris-grip,crumble-anatomy,anatomy-providers,tetrapod,rooftop-stand}.test.js
```
