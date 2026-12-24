# Critique of the face, 24 December 2026

The owner did not trust the judgement of the assistant about its own pictures, and asked for isolated agents for fair criticism. This page keeps the critiques, and what was done with each point.

## Gemini, given by the owner

Input: the picture of the function head in a one-sided smile, and a three-quarter view. The question named it a "realtime sdf character", so the praise in the answer is not a blind judgement. Points, short:

| Part | Point |
| --- | --- |
| Nose | bridge too straight, wide and like a cylinder; wings pinched; no plane change between bone and cartilage; hard crease at the cheek |
| Upper lip | groove above it too deep and sharp in the three-quarter view; red of the upper lip goes back too fast to the corner |
| Under the eye | even, puffy bulge from lower lid to cheek |
| Mouth corner | a dip near the corner looks like a fault of the join |
| Lower lid | low and flat, with a thin bright edge; it does not lie on the eyeball |
| Upper lid | fold thick and soft; too little shade on the iris: sleepy |
| Eye | highlight on the cornea too weak |
| Hair | hard steps at the edge to forehead and cheek |
| Brows | flat on the skin |
| Skin | even in colour; even in shine; more shade in nostrils, line of the mouth, below the lashes |

## Isolated agents, round 1

Four agents, each with an empty context. None knew which version was new, and none got an opinion or a reason. Pictures of 683 x 666 points, software WebGPU, function head on, shirt off and underwear on: [old above, new below](face-critique/round1-old-above-new-below.jpg). Old: the app online on 24 December. New: `cea45e81`.

| | Old | New |
| --- | --- | --- |
| Mark for realism, 0 to 10, no hints | 4 | 4 |
| Front | | better, high confidence (neck) |
| Three-quarter | | better, low confidence |
| Profile | better, low to medium confidence | |
| One-sided smile | | better, high confidence (neck) |
| Hair | better in front (slightly), profile (slightly), smile (slightly) | better in three-quarter (slightly) |
| Lips | better in front, three-quarter, profile | better in the smile (slightly) |

Key: pair 1 X new, pair 2 X old, pair 3 X old, pair 4 X new.

Result: the neck is corrected. The hair and the lips at rest are not better than before. The change of the lip outline made the lower lip too pale and thin. The assistant had written "the plastic look is gone" and "natural" before this test; both were wrong.

### No hints, new version

All four images show the same digital woman: auburn bob, green eyes, grey backdrop. I judge them to be 3D computer renders, probably realtime. I am about 97% sure they are not photographs. I cannot tell the exact technique (mesh or other).

**1. Front view, neutral face**
- High: the hair is two stiff, flared slabs with blunt ends, like a wig or thatch. It does not fall by gravity or rest on the neck or shoulders.
- High: the hair outline (both sides) is jagged, with angular wire-like loops.
- High: the skin is smooth and waxy. Almost no pores are visible, though resolution limits this.
- Medium: a dotted white line runs along the chin edge, with a white dash at the right jaw. This is a render fault.
- Medium: pale specks sit in or under the nostrils.
- Medium: the nose is long, with a wide, soft lower half. The nostrils are poorly formed.
- Medium: the neck is a wide column with hard vertical shadow lines. The head looks set on top of it.
- Medium: the face is long, with a large, smooth forehead. The hairline is a cap edge with short bristles.
- Medium: blotchy shading and lumps beside the mouth corners, mostly image right.
- Low: brows are stippled dashes. Lashes are sparse and spiky. The ears are mostly hidden, plain slivers.
- Low: the parting ends in a pale notch at top right.

**2. Three-quarter view**
- High: a pale grey-white blob at the near mouth corner, like a tooth or a hole through the lips.
- Medium: a pale blob in the nostril.
- Medium: the hair is a heavy helmet. Strands are coarse and evenly spaced, and the face edge is abrupt.
- Medium: the jaw is soft and undefined, and it runs into a thick neck. The orange-brown shadow under it looks painted.
- Medium: the brow tail breaks into a faint smear.
- Low: dark wire-like outline along the far forehead and hair.

**3. Profile**
- High: the mouth corner is a dark hole with a white speck. The lips look cut and do not close.
- High: the eye is a flat wedge. The iris reads as a dark strip, and a dark spike and thin vertical line run down from the lower lid like a crack.
- High: the hair is a flat curtain of parallel fibres that covers the ear and neck. Short spikes stand up at the top front.
- Medium: white blob at the nostril. The nostril wing is weak.
- Medium: the nose is large and projects far. The chin and under-jaw are rounded and heavy.
- Low: hard, slightly aliased profile edge.

**4. Front view, lopsided mouth, lowered lids**
- High: the mouth is pushed to image left and raised there, but the cheek and the fold beside the nose hardly respond. It looks like a slid mouth or facial palsy, not an expression.
- Medium: the half-closed lids look drugged. Lid thickness and folds are weak.
- Medium: smeared patches on both lower cheeks.
- Low: a few white pixels remain at the chin. The hair is identical to image 1, with the same faults.

**Convincing**
- The irises and catchlights in 1 and 2.
- The general skin colour, with redder nose and cheeks, and the moles.
- Soft key light and backdrop.
- Mild facial asymmetry.
- The brow, eye and cheek area in image 2 is the best part. At thumbnail size, image 2 could pass briefly.

**Worst first:** hair, mouth corner, profile eye, waxy skin, white specks.

**Score: 4/10.** It is a competent game-type character, and no image would pass as a photograph at this size.

### No hints, old version

**What the images show**
All four show the same auburn-haired young woman on a grey studio backdrop.
- 1: front view, neutral.
- 2: three-quarter view.
- 3: profile.
- 4: front view, lids lowered, mouth pulled sideways.

**Medium:** 3D computer render, probably realtime, with strand or card hair. Certainty about 98%. I cannot tell the exact technique (mesh or other). None passes as a photograph.

**High disturbance**
- 1 and 4, jaw edge (about 250-440, 500-558): a thin pale line follows the chin and jaw. The head looks like a mask placed in front of the neck.
- 1 and 4, neck base (about 235-450, 555-610): skin-coloured flaps with sharp points stand out on both sides, like a torn paper collar. Thin red-brown loops float above them. This is broken geometry, not anatomy.
- 1 and 4, hair: two heavy, wedge-shaped slabs flare away from the neck and end in ragged, chopped ends. Background shows between hair and neck. It looks like a poor wig.
- 3, below the eye (about 375, 285-300): a dark crack or stray line runs down the cheek from the lid.
- 2 (about 345, 450) and 3 (about 385, 447): a pale, tooth-like fragment shows through the mouth corner while the lips are otherwise closed. 4 has a smaller pale spot at the left corner (about 288, 445).
- 2, nose base to lips (about 410, 390-455): a broken dark line runs down the far contour, like a seam.

**Medium**
- All, nostrils: pale blobs inside or at the rim, clearest in 3 (about 425, 383). They look like a stud or an artefact. In 1 and 4 a dark curved line marks the left nostril wing (about 302, 372).
- 3, profile: large, heavy nose tip; short, pinched lips; weak lower face; little bony jaw definition.
- 3, eye: flat grey-white wedge with a thin iris. It does not look like a wet sphere behind lids.
- 1 and 4: long, broad nose with a hard highlight stripe; wide, smooth cheeks; narrow chin. The face looks stretched.
- 4, mouth: the lips slide sideways with a crease at the left corner, but the cheek and chin barely respond. It looks like a deformation, not an expression.
- All, skin: smooth and waxy. Blush is in soft airbrushed patches, and there is almost no visible pore detail at this size.
- 2, neck: the front edge ends in an abrupt vertical cut (about 285, 560-665). The throat has no believable form.
- Hairline (1, 2, 4): abrupt, dense cap edge with few fine transition hairs.
- 1, 2 and 3: jagged black wires outline the crown.

**Low**
- Brows: stippled, reddish, and fading into a smear at the tail (2, 3).
- Lashes: sparse, clumped, pale below (1, 4).
- Eyes in 1: slightly blank stare; irises very saturated.
- Moles: few, isolated, like placed dots.
- Clothing (1, 4): flat blue-grey shapes with stepped edges and no visible fabric.
- Ears are almost fully hidden; I cannot judge them.

**What convinces**
- Iris colour and catchlights in 1 and 2.
- Hair colour variation and strand direction on the crown and in the mass of 2.
- Lip colour and soft sheen.
- Warm key light and the soft shadow side of the face.
- Slight facial asymmetry.
- 2 is the best image: at thumbnail size, cropped to eyes, brow and cheek, it comes nearest to a photograph.

**Limits:** the images are about 680 pixels wide, so I cannot judge fine pores, tear film or individual lash roots.

**Score for the set: 4 / 10.** The materials are decent for a game character. The jaw line, neck flaps, mouth and eye leaks, and wig-like hair show at once that it is synthetic.

### Comparison of pairs

I judged all eight images by eye at the supplied size, with no zoom or measurement.

**Pair 1 (front, neutral)**
- Hair: Y, slightly. The lower lengths break into locks. X is two solid, brush-like wedges. Both are bad at the ends.
- Face and lips: Y, slightly. The lips are fuller with a clearer border and soft shine. X's lips are flat, and the lower lip fades into the chin.
- Neck: X, by a lot. In Y the neck is a separate tube inside an open skin "collar". There are cut, pointed edges and dark gaps on both sides, just above the shoulders, with thin reddish loops.
- Skin and shine: no clear difference.
- Edges: X. Y has a continuous pale line under the whole jaw. X has only a broken dotted line under the chin and a short white dash at right.
- **Overall: X, high confidence.** Y's neck looks like a broken model.

**Pair 2 (three-quarter)**
- Hair: Y, slightly, for a cleaner fall. X has more wave, but its locks look clumped and its lower edge is ragged. Neither looks like real hair.
- Face and lips: X for lip volume and colour. Y's lower lip is almost absent: a pale strip that merges with the chin. Both have a pale, tooth-like fleck at the near mouth corner.
- Neck: Y, slightly. The front of the throat has a natural curve. X's throat edge is a straight vertical cut, with a hard-edged shadow shape on the side of the neck.
- Skin and shine: no clear difference.
- Edges: Y. X has a broken black line from the nostril down across the upper lip to the mouth.
- **Overall: Y, low confidence.** X has the better mouth, but the black line and the straight throat spoil it.

**Pair 3 (profile)**
- Hair: X, slightly. It has visible locks and variation. Y is a uniform, thatch-like mass. Both are too thick and cover the ear and most of the neck.
- Face and lips: X. The lips have believable fullness. Y's lower lip is thin, pale and recessed.
- Neck: no clear difference; hair hides most of it.
- Skin and shine: no clear difference.
- Edges: Y, slightly. X has a more visible dark crack below the eye and a brighter fleck at the mouth corner. Y has fainter versions of both.
- **Overall: X, low to medium confidence.**

**Pair 4 (front, asymmetric mouth, lowered lids)**
- Hair: Y, slightly, for the same reason as pair 1.
- Face and lips: both bad. X's mouth is pulled to image left and looks smeared, but the lips and corner move together. In Y the lips stay near the centre while a separate crease runs out to image left, with a pale fleck at the corner, so the mouth looks detached from its corner. X, slightly.
- Neck: X, by a lot. Y has the same open collar and gaps.
- Skin and shine: no clear difference.
- Edges: X. Y has the pale line round the jaw. X has a few white dots under the chin.
- **Overall: X, high confidence.**

**Faults in both versions, worst first**
1. Hair: a heavy helmet or wig shape. In front view it stands away from the neck in two wedges with chopped, bristly ends. Coarse, wiry strands and a jagged, dark-outlined silhouette.
2. Mouth corners: a pale fleck in three-quarter and profile views, and smeared, pinched corners in front view. The asymmetric expression does not look like muscle movement.
3. Nostrils: pale lumps inside the openings in every view. They look like beads or holes in the model.
4. Eye corner in profile: a dark crack runs down the cheek from the lower lid. The eyeball looks like a flat grey wedge.
5. Jaw and neck: visible seam marks under the chin in front view. The neck is wide, long and column-like, with little throat anatomy.
6. Skin: smooth and waxy, with blotchy pink patches and almost no visible pores. Orange-brown shading under the jaw looks painted.
7. Nose: large and bulbous at the tip, with a long upper section that looks moulded.
8. Brows: they look stamped on, and the tails smear towards the temple in side views.
9. Hairline: an abrupt, dark, cap-like edge at the forehead.
10. Eyes: a blank stare, with sparse, spiky lashes.

Neither version passes as a real person in any view.

### Anatomy and rendering, new version

Review of set_k, images 1-4. "Image left" and "image right" are sides of the picture. Causes are inferred from the pictures only.

**Does image 4 read as a smile? No.** The image-left mouth corner moves outward and slightly up, and the upper lip lifts and buckles beside the centre. The cheek does not rise and there is no clear nasolabial fold. The lids drop from above instead of being pushed up from below. It reads as a sneer, a mouth pulled sideways, or numbness after a dentist visit.

#### P1: stops belief at once

1. **Hair shape (1, 4).** Two stiff slabs flare away from the head, widest at jaw level, with blunt ends in mid-air and background visible between hair and neck. Real hair of this length falls under its weight, lies against the ear, jaw and neck, and curves round the head. *Correct:* bring the side hair in to touch the jaw and neck, remove the outward flare, taper the ends, vary lock length, and close the gap with back hair.

2. **Smile mechanics (4, image-left mouth).** *Correct:* pull the corner up and back towards the cheekbone, not sideways. Keep the upper lip smooth and slightly thinner as it stretches. Raise the cheek, deepen the fold from nose wing to corner, add a small corner pit, and lift the lower lid slightly. Remove the upper-lid droop.

3. **Mouth corner open (2, 3; about x345 y450 and x385 y447).** A dark hole with a pale fleck shows at the corner while the lips are closed. Real lips meet along the full line and end in a small, soft, closed recess. *Correct:* seal the lips to the corner and stop teeth or inner-mouth geometry showing through.

4. **Pale objects in the nostrils (1, 4 at both nostrils; 2 at x395 y385; 3 at x425 y383).** Light grey lumps sit in the openings and look like a stud or debris. A real nostril is a dark, warm cavity with a soft rim. *Correct:* remove the intersecting or unshaded surface, deepen the cavity and darken it to red-brown.

#### P2

5. **Profile eye (3, x350-385 y250-310).** The eye is a flat grey wedge with little corneal bulge, and a dark line runs from the lower lid down the cheek like a crack. *Correct:* show a convex cornea in front of the iris, give the lids thickness wrapped round the ball, and remove the seam.

6. **Head and neck proportions (1, 4).** The cranium and hair mass are wide, the face narrows to a small chin, and the neck is a long, almost straight column. The shoulders fall away steeply. *Correct:* slope the trapezius into the neck, show the sternomastoids converging on the sternal notch, and raise and widen the shoulder line. The crop hides the full shoulder width, and lens distortion may contribute.

7. **Jaw and under-chin (2, 3).** The jaw is a smooth, rounded bag with no clear angle or border, and it runs into the neck. *Correct:* define the mandible border from chin to angle, and make a clear plane change under it.

8. **Hairline (1, 4 forehead; 2 temple).** Dense hair starts along a smooth arc, like a cap or wig. *Correct:* use an irregular line with fine, short, sparse hairs, visible scalp between roots, temple recession, and a readable parting.

9. **Hair strands (all).** Strands are coarse, dry and wiry, with a jagged fringe round the silhouette. In 3 the side is one flat sheet of fur. *Correct:* use finer strands grouped in locks, a continuous highlight band, and fewer, longer flyaways.

10. **Skin (all).** Broad soft gradients with almost no pores look like wax. Red-orange patches on the lower cheek and jaw (1, 4 image right; 2 jaw) look like a rash or light leak. *Correct:* add pore-scale relief, break up the shine by zone, and reduce saturation in the shadow edge.

11. **Lower-face lumps (1, 4).** Pale bulges and dents beside the mouth and chin do not follow anatomy. *Correct:* smooth them into one cheek-to-chin plane.

#### P3

12. **Nose (1-3).** The tip is large and bulbous and the wings are weakly separated from it. *Correct:* narrow the tip slightly and define the wing crease. This could be individual character.

13. **Brows (1, 2).** Reddish, stamped-looking strokes; the outer tail fades to a drawn line. *Correct:* root individual hairs with changing direction.

14. **Lashes (1, 4).** Sparse, pale clumps, untidy at the inner corners. *Correct:* finer, darker, curved lashes, densest in the outer half.

15. **Image artefacts (1, 4).** White dotted pixels run along the chin edge (1, x310-425 y505-555), with fewer in 4. *Correct:* fix the edge samples.

#### Cannot judge
- Ears: only slivers show in 1 and 4; hair covers them in 2 and 3.
- Skull back: cropped or covered in 2 and 3.
- Iris detail, tear line and fine lip texture: too small at this resolution.
