# Twelve adults at the bin

Record of 22 December 2026. The owner asked for "5 more female shaped bodies and 6 more male, different ages, heights, body ratios", all to start
with the best present weights of Ana and to be tuned after that.

Pages: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/people.html (all twelve side by side) and
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/ana.html?who=ruth (one person at the bin).
Code: `rummage/src/d3/people.rs` (parameters to model), `rummage/src/bin/people3.rs` (tests), `docs/studies/rummage/figure.js` (picture).

![The twelve side by side](rummage/people/line-up.jpg)

## 1. The people

They come from `cast` in `scripts/heath-presets.mjs`: 6 F and 6 M with length and girth ratios. They are an invented cast. Ana takes the place of Mira,
the entry that is nearest to her numbers. `kg` in that file is the mass for the old standing solver and does not agree with the picture (Leon has 110 kg
and a volume of 91.8 L). Thus the mass here is the volume of the picture x 0.946 kg/L. The factor is that of Ana (74 kg, 78.2 L with clothes, shoes and hair).
All entries of `cast` have legs of the same length. Thus each person also has a size (0.875 to 1.01) for the whole body. Ages and sizes are choices.
\* Ana is 33 (owner decision, 23 December 2026; before that 28). Face and skin have the form and the look of 33. The simulation keeps 31 for strength and senses (people.rs).

| Person | Form | Age | Height (m) | Mass (kg) | Shoulder / hip width, joints (m) | Arm (m) | Trunk / arms / legs (% of mass) | Leg, arm strength (Ana = 1, N m) | the same against own load | Slower muscles | Hip flexion limit (deg) |
|---|---|---:|---:|---:|---|---:|---|---|---|---:|---:|
| Ana | F | 28* | 1.79 | 74.0 | 0.37 / 0.19 | 0.51 | 50 / 10.0 / 32 | 1.00, 1.00 | 1.00, 1.00 | 1.00 | 125 |
| Anya | F | 24 | 1.61 | 50.9 | 0.29 / 0.17 | 0.45 | 48 / 7.9 / 34 | 0.73, 0.73 | 1.16, 1.16 | 1.00 | 125 |
| Nell | F | 35 | 1.81 | 80.7 | 0.38 / 0.19 | 0.56 | 52 / 11.0 / 31 | 1.06, 1.06 | 1.01, 1.01 | 1.00 | 125 |
| Jules | F | 46 | 1.62 | 68.0 | 0.34 / 0.21 | 0.47 | 50 / 7.6 / 36 | 0.91, 0.91 | 1.08, 1.08 | 1.01 | 125 |
| Ruth | F | 58 | 1.69 | 88.8 | 0.41 / 0.22 | 0.49 | 57 / 7.9 / 30 | 1.00, 1.00 | 0.90, 0.90 | 1.04 | 123 |
| Alma | F | 76 | 1.62 | 56.6 | 0.31 / 0.18 | 0.48 | 54 / 8.5 / 31 | 0.55, 0.55 | 0.82, 0.82 | 1.13 | 110 |
| Eli | M | 22 | 1.72 | 63.5 | 0.34 / 0.18 | 0.51 | 50 / 8.6 / 32 | 0.97, 1.08 | 1.17, 1.30 | 1.00 | 125 |
| Leon | M | 28 | 1.82 | 86.8 | 0.39 / 0.20 | 0.54 | 53 / 9.5 / 30 | 1.39, 1.55 | 1.19, 1.33 | 1.00 | 125 |
| Omar | M | 41 | 1.80 | 99.0 | 0.47 / 0.20 | 0.53 | 51 / 11.3 / 31 | 1.53, 1.70 | 1.14, 1.27 | 1.01 | 125 |
| Robin | M | 52 | 1.82 | 117.7 | 0.48 / 0.22 | 0.54 | 59 / 8.9 / 26 | 1.65, 1.84 | 1.06, 1.18 | 1.03 | 125 |
| Ian | M | 67 | 1.92 | 92.0 | 0.39 / 0.20 | 0.59 | 55 / 8.7 / 29 | 1.21, 1.35 | 0.96, 1.07 | 1.07 | 118 |
| Finn | M | 78 | 1.64 | 86.2 | 0.43 / 0.21 | 0.47 | 55 / 7.9 / 30 | 0.92, 1.03 | 0.84, 0.94 | 1.13 | 111 |

Strength is the greatest moment of hip and shoulder. "Against own load" is that moment divided by mass and length: 1 is Ana.

## 2. One solver for all sizes

The solver runs in the units of the body: one length unit is the size of the person, one mass unit is mass / 74 kg, gravity stays 9.81 m/s2, thus one time
unit is the square root of the size (dynamic similarity, Hof 1996). The bin, the objects and the pushes are in metres, kilograms and N s and are
converted at the start of a trial. Thus all gains, thresholds and sense scales of Ana keep their meaning, and no reflex needed a new value.
Ana has size 1 and mass 1. The program `same3` makes a fingerprint of ten of her trials and three pushes; it is the same, bit for bit, before and after this work.

A side effect: the control step and the delays of sight are 0.94 to 1.005 of Ana's in seconds.

## 3. Numbers and their sources

According to PubMed, and to the open tables that these papers give:

| What | Values | Source |
|---|---|---|
| Mass share, mass centre and inertia of the segments, F and M | table 4; the ratio M / F changes the numbers of Ana | de Leva 1996, https://doi.org/10.1016/0021-9290(95)00178-6 |
| Strength with age | median grip strength at the age / at 30 years: F 58 y 0.88, F 76 y 0.66, M 52 y 0.93, M 67 y 0.81, M 78 y 0.65 | Dodds 2014, https://doi.org/10.1371/journal.pone.0113637 |
| Check of that curve on other muscles | 20 to 40 % less moment at 72 y than at 23 y | Thelen 1996, https://doi.org/10.1093/gerona/51a.5.m226 |
| Strength, M against F of the same mass | arms x 1.42, trunk and legs x 1.28 | derived from muscle mass: Janssen 2000, https://doi.org/10.1152/jappl.2000.89.1.81 |
| Shoulder and hip flexion range | shoulder -5 (M) and -6 (F) deg, hip -6 (M) and -7 (F) deg for each 10 years after 55 | Stathokostas 2013, https://doi.org/10.1155/2013/743843 |
| Lower back | bending -12 %, leaning back -31 % above 50 y | Dreischarf 2014, https://doi.org/10.1371/journal.pone.0116186 |

Choices, with no source for the exact number:
- Strength goes with mass to the power 0.7, as in the earlier Ana.
- The age curve of grip is used for all muscles.
- The shoulder number is for abduction; here it lowers all of the upper edge of the reach.
- Loss of the lower back increases in a line from 30 to 60 years.
- Muscles become slower with age: rise and fall time x 1.13 at 76 to 78 years. Thelen 1996 gives a slower rise of moment (25 to 36 %), of which most comes
  from the lower peak here; the rest is this factor.
- Segment mass follows the girth and length of the picture, then the sum is made equal to the mass.
- Hand size goes with arm length.
The body has no illness, no pain and no model of a person who trains. Nothing here is medical advice.

## 4. Picture and contact shapes

The same shape numbers move the mesh and make the solver body. Table: distance from the contact shape to the surface of the dressed mesh, median and 90th
percentile in mm (plus: the picture is outside). Program: `rummage/ana-bin/surface.mjs`.

| Person | pelvis | chest | upper arms | forearms | thighs | shanks | head | hand joints: wrist, finger tips |
|---|---|---|---|---|---|---|---|---|
| Ana | 11, 28 | 21, 57 | 6, 12 | 17, 51 | 11, 28 | 9, 28 | 27, 56 | -2, -5 (x, z); -15 |
| Anya | 14, 30 | 35, 58 | 22, 32 | 27, 44 | 10, 25 | 9, 21 | 24, 48 | -1, -0 (x, z); -13 |
| Nell | 5, 26 | 26, 65 | 9, 20 | 18, 47 | 14, 24 | 3, 23 | 20, 46 | -1, -3 (x, z); -18 |
| Jules | 1, 21 | 14, 43 | 21, 31 | 23, 41 | 11, 30 | 4, 23 | 26, 50 | -1, -1 (x, z); -14 |
| Ruth | 20, 55 | 28, 76 | 27, 39 | 24, 40 | 14, 34 | 6, 26 | 23, 52 | -1, 0 (x, z); -15 |
| Alma | 25, 60 | 34, 61 | 32, 44 | 30, 43 | 15, 29 | 12, 27 | 17, 44 | -1, 3 (x, z); -15 |
| Eli | 11, 33 | 29, 61 | 23, 34 | 35, 52 | 17, 31 | 21, 34 | 2, 44 | -2, 2 (x, z); 1 |
| Leon | 8, 35 | 40, 70 | 16, 27 | 29, 52 | 15, 32 | 16, 32 | 2, 42 | -2, -2 (x, z); 1 |
| Omar | 11, 37 | 37, 65 | 25, 38 | 30, 49 | 22, 32 | 19, 40 | 4, 43 | -2, 0 (x, z); 1 |
| Robin | 5, 33 | 15, 52 | 18, 29 | 27, 49 | 17, 35 | 15, 35 | 3, 43 | -2, -2 (x, z); 1 |
| Ian | 22, 48 | 54, 88 | 21, 32 | 33, 53 | 17, 35 | 20, 35 | 2, 47 | -0, 0 (x, z); 1 |
| Finn | 6, 31 | 8, 36 | 16, 27 | 28, 48 | 15, 34 | 15, 32 | 1, 42 | -2, -2 (x, z); 2 |

Clothes make most of the difference; Ana has thin clothes and has the smallest values at the arms. The finger tips of the F mesh are about 15 mm
lower than the straight simulated finger.
Mesh M has a curled hand, thus it has its own table of places for thumb and fingers (`HANDS` in `figure.js`).

## 5. Standing and pushes

No new gains. Impulses are scaled with body mass. Body 2 (human joint limits).

| Person | 20 s quiet | mass centre moves (mm) | foot force / weight (N) | least strength that stands 20 s | 8 feet fixed, with steps | 14 feet fixed, with steps | 20 feet fixed, with steps | 30 feet fixed, with steps | 40 feet fixed, with steps | 50 feet fixed, with steps |
|---|---|---:|---|---:|---|---|---|---|---|---|
| Ana | stands | 29.5 | 725.9 / 725.9 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Anya | stands | 25.2 | 499.3 / 499.3 | 40 % | 8, 8 | 7, 8 | 3, 8 | 0, 8 | 0, 8 | 0, 6 |
| Nell | stands | 29.1 | 791.7 / 791.7 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Jules | stands | 26.3 | 667.1 / 667.1 | 40 % | 8, 8 | 7, 8 | 3, 8 | 0, 8 | 0, 8 | 0, 5 |
| Ruth | stands | 28.5 | 871.1 / 871.1 | 40 % | 8, 8 | 7, 8 | 3, 8 | 0, 8 | 0, 8 | 0, 6 |
| Alma | stands | 27.4 | 555.2 / 555.2 | 40 % | 8, 8 | 7, 8 | 3, 8 | 0, 8 | 0, 8 | 0, 3 |
| Eli | stands | 26.4 | 622.9 / 622.9 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Leon | stands | 28.3 | 851.5 / 851.5 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Omar | stands | 28.6 | 971.2 / 971.2 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Robin | stands | 28.9 | 1154.6 / 1154.6 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Ian | stands | 30.7 | 902.5 / 902.5 | 40 % | 8, 8 | 7, 8 | 5, 8 | 0, 8 | 0, 8 | 0, 8 |
| Finn | stands | 28.4 | 845.6 / 845.6 | 40 % | 8, 8 | 7, 8 | 3, 8 | 0, 8 | 0, 6 | 0, 6 |

All twelve stand at 40 % of their own strength, the lowest value in the test (the reflex now knows the strength). The weakness of age is part of the 100 % of a person.

## 6. The network of Ana in the other bodies (zero-shot)

### 6.1 Final body, two networks of Ana

200 unseen bins for each person, the same bins for all; the error is about +-7 points. "Same bin": the same bin in metres. "Bin at hip height": the height of the rim
is multiplied by the size of the person; all other sizes stay. The new network is the network of Ana after more practice on the final body with more kinds of bins (22 December, 10:18 UTC).

| Person | new network: same bin | falls | new network: bin at hip height | falls | old network: same bin | old network: bin at hip height | script: same bin | script: bin at hip height |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ana | 92 % | 0 % | 92 % | 0 % | 71 % | 71 % | 42 % | 42 % |
| Anya | 41 % | 12 % | 49 % | 6 % | 48 % | 46 % | 26 % | 22 % |
| Nell | 54 % | 0 % | 55 % | 0 % | 4 % | 4 % | 38 % | 48 % |
| Jules | 74 % | 0 % | 84 % | 0 % | 50 % | 46 % | 40 % | 41 % |
| Ruth | 75 % | 0 % | 83 % | 0 % | 26 % | 20 % | 39 % | 42 % |
| Alma | 58 % | 0 % | 75 % | 0 % | 12 % | 6 % | 34 % | 49 % |
| Eli | 88 % | 2 % | 90 % | 0 % | 66 % | 68 % | 42 % | 42 % |
| Leon | 80 % | 0 % | 80 % | 0 % | 11 % | 11 % | 44 % | 44 % |
| Omar | 84 % | 0 % | 84 % | 0 % | 27 % | 27 % | 47 % | 47 % |
| Robin | 52 % | 2 % | 60 % | 1 % | 8 % | 5 % | 47 % | 48 % |
| Ian | 20 % | 1 % | 20 % | 2 % | 0 % | 0 % | 32 % | 28 % |
| Finn | 78 % | 0 % | 84 % | 0 % | 40 % | 40 % | 38 % | 40 % |

Mean over the twelve, same bin: new network 66 %, old network 30 %. More kinds of bins in the practice of one body also helped the other eleven bodies.
Ian, with the longest arm, is still the worst. Anya, the smallest arm and the narrowest shoulders, is the only person who falls often.

### 6.2 Old network, before the final body

200 unseen bins for each person, the same for all; the error is about +-7 points. "Same bin": the same bin in metres. "Bin at hip height": the height of the rim is multiplied
by the size of the person; all other sizes stay. Body 1 is before the joint limits. No person fell in any of these trials.

| Person | body 1: same bin | body 1: bin at hip height | body 2: same bin | body 2: bin at hip height | body 2, drives not scaled: same bin | script, body 2: same bin | script, body 2: bin at hip height |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ana | 75 % | 75 % | 74 % | 74 % | 74 % | 45 % | 45 % |
| Anya | 44 % | 38 % | 46 % | 39 % | 48 % | 29 % | 21 % |
| Nell | 4 % | 3 % | 2 % | 2 % | 4 % | 34 % | 48 % |
| Jules | 50 % | 42 % | 50 % | 40 % | 43 % | 32 % | 42 % |
| Ruth | 27 % | 24 % | 24 % | 17 % | 27 % | 34 % | 46 % |
| Alma | 16 % | 16 % | 6 % | 4 % | 12 % | 32 % | 48 % |
| Eli | 72 % | 71 % | 64 % | 64 % | 45 % | 46 % | 44 % |
| Leon | 14 % | 14 % | 10 % | 10 % | 6 % | 46 % | 46 % |
| Omar | 37 % | 37 % | 30 % | 30 % | 10 % | 47 % | 47 % |
| Robin | 4 % | 4 % | 4 % | 3 % | 2 % | 42 % | 48 % |
| Ian | 2 % | 1 % | 0 % | 0 % | 0 % | 26 % | 26 % |
| Finn | 40 % | 38 % | 36 % | 30 % | 34 % | 33 % | 38 % |

"Drives scaled": a drive of the network gives the same share of the load of the own body, thus a strong body does not overshoot. Without this the
strong bodies lose more, and the weak bodies lose a little less.

Why most of them win less with the old network: `people3 why` gives Ana one difference at a time (60 bins).

| Body | from Leon | from Ian |
|---|---:|---:|
| Ana with nothing changed | 77 % | 77 % |
| Ana with the trunk length of the other person | 77 % | 48 % |
| Ana with the arm length of the other person | 35 % | 0 % |
| Ana with the shoulder width of the other person | 80 % | 77 % |
| Ana with the hip of the other person | 77 % | 67 % |
| Ana with the waist of the other person | 77 % | 78 % |
| Ana with the ribs of the other person | 73 % | 77 % |
| Ana with the leg girth of the other person | 73 % | 77 % |
| Ana with the arm girth of the other person | 75 % | 72 % |
| size | 77 % | 75 % |
| mass | 75 % | 72 % |
| form (and strength) | 77 % | 77 % |
| age | 80 % | 63 % |
| the other person without the arm length | 62 % | 28 % |
| the other person complete | 10 % | 0 % |

The network has learned the length of Ana's arm: an arm that is 23 mm longer (Leon) costs half of the wins, and 71 mm (Ian) costs all of them.
A longer trunk also costs wins (122 mm, Ian). Size, mass, sex and width cost little; age costs some.

### 6.3 Why Ian wins least, and why Anya falls

New network, 60 bins for each value (error about +-12 points). `people3 rims`, `people3 why`, `people3 ends`; data: `rims.txt`, `why-new.txt`, `ends-anya.txt` in `rummage/people/`.

| Rim | Ana wins | Ana falls | Anya wins | Anya falls | Ian wins | Ian falls | Ian, script wins |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0.60 m | 90 % | 0 % | 51 % | 1 % | 18 % | 0 % | 48 % |
| 0.64 m | 91 % | 0 % | 63 % | 1 % | 23 % | 0 % | 45 % |
| 0.68 m | 91 % | 0 % | 45 % | 5 % | 23 % | 3 % | 41 % |
| 0.72 m | 90 % | 0 % | 15 % | 16 % | 16 % | 1 % | 16 % |
| 0.76 m | 55 % | 0 % | 1 % | 38 % | 11 % | 0 % | 6 % |
| 0.80 m | 3 % | 10 % | 0 % | 65 % | 11 % | 1 % | 11 % |
| 0.84 m | 0 % | 31 % | 0 % | 78 % | 1 % | 11 % | 0 % |
| 0.88 m | 0 % | 45 % | 0 % | 83 % | 0 % | 31 % | 1 % |

The usual script and the network do not know the height of the rim. The script of `high3` is told the rim, and only its three heights follow it. It shows what the body can do (40 bins, error about
+-15 points):

| Rim | Anya, usual script: wins / falls | Anya, script told the rim: wins / falls | Ian, usual script: wins / falls | Ian, script told the rim: wins / falls |
|---|---:|---:|---:|---:|
| 0.60 m | 20 % / 2 % | 25 % / 7 % | 47 % / 0 % | 30 % / 22 % |
| 0.64 m | 37 % / 5 % | 32 % / 10 % | 50 % / 7 % | 32 % / 22 % |
| 0.68 m | 30 % / 7 % | 35 % / 5 % | 45 % / 15 % | 30 % / 25 % |
| 0.72 m | 15 % / 17 % | 37 % / 5 % | 15 % / 20 % | 37 % / 10 % |
| 0.76 m | 7 % / 47 % | 32 % / 7 % | 2 % / 27 % | 52 % / 15 % |
| 0.80 m | 5 % / 52 % | 30 % / 5 % | 12 % / 40 % | 45 % / 7 % |
| 0.84 m | 0 % / 92 % | 17 % / 10 % | 0 % / 97 % | 50 % / 12 % |
| 0.88 m | 0 % / 97 % | 10 % / 22 % | 0 % / 100 % | 60 % / 15 % |

**Ian: mostly practice, and a higher bin is easier for the body.** The usual script wins about twice the share of the network at the usual rims, so the body can do more than the network
does. With the script that is told the rim, Ian wins about 30 % at 0.60 to 0.68 m and 50 to 60 % at 0.76 to 0.88 m: the usual bin is low for this body. But the present network does not use this: it wins no more
at a higher bin. The difference that costs the network most is the arm: Ana with Ian's arm length falls from 98 % to 53 %, with Ian's trunk length to 78 %; with any other single difference
she keeps 88 % or more. Ian with Ana's arm length wins 67 % (Ian complete in the same 60 bins: 12 %).

**Anya: the hand is carried too low over a high rim, and the feet stay in place.** A rim of 0.72 m is 0.78 of Anya's length unit, and the first network practice of Ana had few rims so high; Ana also falls at 0.80 m.
Three of the four falls in 60 trials go backward. For two of these the forces are recorded: the forearm lies on the rim with 20 to 40 N, and the body moves back slowly for about one second or
more, until the mass centre is 0.32 of a length unit behind the feet. In the fourth fall the hand leaves the rim and the body goes forward. The usual script falls as often. The script that is told
the rim falls in 5 to 7 % at 0.72 to 0.80 m and not in 17 to 52 %. So the cause is the control of the hand, not the 51 kg and not the gains of the standing reflex. This agrees with the
result for Ana ([rummage-ana.md](rummage-ana.md), "Why she fell at a high rim").

The falls get another chance if a step follows: **the rummaging task does not use the step reflex** (for any person, also Ana).

With the step reflex on, in the same bins (a test only, the task is not changed). The rule for a fall also changes: with steps, a mass centre far from the feet is not yet a fall.

| Rim | Anya falls, no steps | Anya falls, steps | Anya wins, no steps | Anya wins, steps | Ana falls, no steps | Ana falls, steps | Ana wins, no steps | Ana wins, steps |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0.60 m | 2 % | 0 % | 52 % | 52 % | 0 % | 0 % | 90 % | 90 % |
| 0.64 m | 2 % | 0 % | 62 % | 62 % | 0 % | 0 % | 91 % | 91 % |
| 0.68 m | 5 % | 0 % | 45 % | 45 % | 0 % | 0 % | 91 % | 91 % |
| 0.72 m | 15 % | 0 % | 17 % | 17 % | 0 % | 0 % | 90 % | 90 % |
| 0.76 m | 40 % | 15 % | 2 % | 2 % | 0 % | 0 % | 55 % | 55 % |
| 0.80 m | 60 % | 10 % | 0 % | 0 % | 10 % | 3 % | 3 % | 3 % |
| 0.84 m | 82 % | 15 % | 0 % | 0 % | 31 % | 11 % | 0 % | 0 % |
| 0.88 m | 85 % | 22 % | 0 % | 0 % | 45 % | 15 % | 0 % | 0 % |

The next practice will use the step reflex, with a new rule: a trial is lost when the feet go more than 0.40 of a length unit from their start. Tested before it lands, on Anya, Nell, Alma
and Ian: at rims of 0.60 to 0.72 m no trial of the network ended by a fall or by leaving; at 0.76 to 0.80 m, 0 to 20 % left (`rims-steps.txt`).

## 7. Practice

### 7.1 One shared network: result

[Run 51033896527](https://github.com/danbri/glitchcan-minigam/actions/runs/51033896527) on GitHub Actions, 22 December, 10:27 to 14:30 UTC: job `people-shared`, 3 seeds, 240 minutes, 62 to 76 million
control steps for each seed. The start was the network of Ana (`checkpoints/ana-start.pi` and `.vf`), on the final body. All twelve were in practice; of each 19 new trials Ian got 3, Ana, Anya, Nell, Alma and Robin
2, and the others 1 (a choice). There is no size input: the network can find the size only from what it sees (its hand, the bin) and feels.

Test ([run 51082948156](https://github.com/danbri/glitchcan-minigam/actions/runs/51082948156)): the same 200 unseen bins for each person and each network, no help, start from quiet standing. The error of one number is about +-4 points near 90 % and
+-7 points near 50 %. Seed 3 was chosen before this test, from the mean of its last 15 practice exams (92.2 %; seeds 1 and 2: 92.1 and 91.9 %). All data: `rummage/people/shared-win.txt`.

| Person | zero-shot: same bin | falls | hip-height bin | **shared, seed 3**: same bin | falls | hip-height bin | seed 1: same bin | seed 2: same bin | shared, seed 3, with steps | script |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Ana | 92 % | 0 % | 92 % | 94 % | 0 % | 94 % | 94 % | 94 % | 94 % | 56 % |
| Anya | 41 % | 12 % | 49 % | 90 % | 0 % | 88 % | 89 % | 91 % | 90 % | 36 % |
| Nell | 54 % | 0 % | 55 % | 94 % | 0 % | 92 % | 90 % | 92 % | 94 % | 46 % |
| Jules | 74 % | 0 % | 84 % | 94 % | 0 % | 96 % | 90 % | 94 % | 94 % | 47 % |
| Ruth | 75 % | 0 % | 83 % | 94 % | 0 % | 95 % | 95 % | 92 % | 94 % | 52 % |
| Alma | 58 % | 0 % | 75 % | 89 % | 0 % | 93 % | 90 % | 90 % | 89 % | 45 % |
| Eli | 88 % | 2 % | 90 % | 93 % | 0 % | 94 % | 93 % | 92 % | 93 % | 54 % |
| Leon | 80 % | 0 % | 80 % | 94 % | 0 % | 94 % | 94 % | 97 % | 94 % | 54 % |
| Omar | 84 % | 0 % | 84 % | 98 % | 0 % | 98 % | 96 % | 96 % | 98 % | 57 % |
| Robin | 52 % | 2 % | 60 % | 98 % | 0 % | 96 % | 92 % | 96 % | 98 % | 46 % |
| Ian | 20 % | 1 % | 20 % | 91 % | 0 % | 90 % | 89 % | 90 % | 92 % | 38 % |
| Finn | 78 % | 0 % | 84 % | 95 % | 0 % | 96 % | 94 % | 94 % | 95 % | 46 % |
| Mean | 66 % | 1 % | 71 % | 94 % | 0 % | 94 % | 92 % | 93 % | 94 % | 48 % |

- **The shared network wins 89 % or more with each body.** The three seeds agree within the error. No person fell on the same bin with seed 3.
- **Ana does not get worse:** 94 % with the shared network, 92 % with her own. This difference is inside the error.
- **No separate networks.** The plan was a network of its own only for a person clearly below Ana. The lowest is Alma, 89 %, against Ana's 94 %: this difference is at the limit of the error. So there is
  no "tuned" column. The stopped runs (7.2) are not a fair comparison: old start, shorter practice.
- The step reflex changes nothing for the shared network at these rims (0.62 to 0.72 m), because it does not fall there.
- The script here is the newer one (tuned with steps on CI), so its numbers are higher than in 6.1.

**High rims.** Wins with the step reflex on, 40 bins for each rim (60 for "Ana: before"; error up to +-16 points). "Before" is the network of Ana. Data: `rims-shared.txt`.

| Rim | Ana: before | Ana: shared | Anya: before | Anya: shared | Ian: before | Ian: shared |
|---|---:|---:|---:|---:|---:|---:|
| 0.60 m | 90 % | 95 % | 52 % | 95 % | 12 % | 92 % |
| 0.64 m | 91 % | 100 % | 62 % | 92 % | 27 % | 97 % |
| 0.68 m | 91 % | 92 % | 45 % | 90 % | 22 % | 95 % |
| 0.72 m | 90 % | 100 % | 17 % | 92 % | 15 % | 92 % |
| 0.76 m | 55 % | 92 % | 2 % | 85 % | 17 % | 97 % |
| 0.80 m | 3 % | 90 % | 0 % | 75 % | 15 % | 82 % |
| 0.84 m | 0 % | 62 % | 0 % | 15 % | 0 % | 70 % |
| 0.88 m | 0 % | 50 % | 0 % | 0 % | 0 % | 45 % |

The shared network also wins at 0.76 to 0.84 m, where Ana's own network fails. A possible reason, not tested: for a small person the same bin is higher in units of the body, so the shared practice had more bins that are high for the body; and it was longer. Falls were 0 % at all these rims, except Anya at 0.88 m (12 %); trials that end because the
feet left the bin are not counted in this table.

**Still wrong: the hand knocks hard.** Of the wins in 60 bins, those with less than 3 mm of overlap in the soft contact (condition 5 of the pass rule for Ana) are 3 of 56 for Ana, 4 of 56 for Anya and 0 of
53 for Ian. The middle of the largest overlap in a trial is 5.2, 4.3 and 8.6 mm; with the network of Ana before this practice it was 4.2, 3.8 and 7.0 mm. This practice had no cost for knocks. The next practice has one (`people3 knocks`, `knocks.txt`).

**Not practised: the time after a win.** A practice trial ends at the win (core over the rim and held for the hold time). On the page the network goes on, and Robin threw the core back into the bin 1.2 s after the win. The page now says
"lifted it, then dropped it". A remedy is practice that continues for a few seconds after the win; it is not done.

### 7.2 Stopped: practice from the old network

Two runs were stopped on 22 December: 51020735082 (one network for each person) and 51020740034 (one network for all). Their start was the old network, which was not the best one, and the
reflex changed after they started. The logs of the first four people are in `rummage/people/old-practice/`. Wins from rest after 63 minutes, 100 bins of the practice exam (not the 200 bins
of the tables above, so do not compare them directly): Ana 72 %, Anya 76 %, Nell 80 %, Jules 83 %. Practice in the own body thus helped Nell most (zero-shot with the same old network: 4 %).
