# Midjourney prompt template for a new figure (NPC)

2026-12-22. Purpose: pictures that we can use to build a new figure on the present bodies, faces and hands. The pictures are references for shape, colour, clothes and hair. They do not become a 3D model by themselves.

**Not verified here:** the official Midjourney pages could not be opened from this machine, and nothing was generated with these prompts. According to a search summary of the official pages, `--oref` (keep one character) works only with version 7, and version 8 uses its Edit Model for this. Test the first picture and correct the words.

## Rules
- Invented adults only. No name of a real person, no "looks like", no photo of a real person as reference.
- Everyday clothes. No logos, no brand names, no names of living artists.
- One figure in each picture, nothing in front of the body, no props in the hands.
- Flat, even light and a plain grey background. Shadows and coloured light would stay in the skin and cloth colours.
- Keep the same description text, word for word, in all pictures of one figure.

## Fill in once for each figure
| Slot | Example |
|---|---|
| `{WHO}` | woman, 58 years old |
| `{BODY}` | 1.69 m tall, heavy build, broad hips, short legs |
| `{FACE}` | round face, wide nose, deep smile lines, dark brown skin, brown eyes |
| `{HAIR}` | short grey tightly curled hair, high hairline, ears visible |
| `{CLOTHES}` | mustard wool cardigan, white cotton shirt, dark blue straight trousers, flat brown leather shoes |
| `{MARKS}` | small scar on left eyebrow, round wire glasses |

## 1. Whole body, front (make this one first)
```
full body reference photo of one invented person, {WHO}, {BODY}, {FACE}, {HAIR}, wearing {CLOTHES}, {MARKS}, standing in a relaxed A-pose, arms 30 degrees away from the body, palms facing the thighs, fingers slightly apart, feet hip width apart, calm neutral face, mouth closed, front view, camera at chest height, long lens, no perspective distortion, flat even studio light, plain mid-grey background, whole figure from head to shoes in frame --ar 2:3 --style raw --stylize 50 --no text, logo, props, shadow, crop
```

## 2. The same person from other sides
Use picture 1 as the character reference (version 7: `--oref URL --ow 300`; version 8: its Edit Model). Change only the view:
```
{the same text}, exact side view from the left
{the same text}, exact back view
```

## 3. Face
```
head and neck reference photo of the same invented person, {WHO}, {FACE}, {HAIR}, {MARKS}, neutral relaxed face, mouth closed, eyes open looking straight ahead, hair away from brows and ears, exact front view, long lens, flat even light, plain mid-grey background, sharp skin detail --ar 1:1 --style raw --stylize 50 --no makeup, smile, shadow, text
```
Repeat with `exact side view from the left` and `three-quarter view`. Then the same words with one expression in each: `broad smile with teeth`, `brows raised in surprise`, `eyes shut tight`. These show where the skin folds, for the 25 face muscles.

## 4. Hair
```
close reference photo of the hair of the same invented person, {HAIR}, {view: front / left side / back / top}, hairline, parting and single locks clearly visible, flat even light, plain mid-grey background --ar 1:1 --style raw --stylize 50 --no hat, shadow, text
```

## 5. Hands and cloth
```
reference photo of both hands of the same invented person, {WHO}, backs of the hands, then palms, fingers slightly apart, no jewellery, flat even light, plain mid-grey background --ar 3:2 --style raw --stylize 50
flat square swatch of {one cloth from CLOTHES}, seen from directly above, even light, no folds, no seams, fine weave visible --ar 1:1 --style raw --stylize 50 --tile
```

## Small figurine look
Replace "reference photo" in 1 to 3 by:
```
product photo of a small hand-painted resin figurine, matte paint, slightly large head and hands, simple clean shapes, seams hidden, no base
```
Keep the pose, light and background text.

## Animal
```
full body reference photo of one adult {ANIMAL}, {BUILD}, {COAT: colour, pattern, hair length}, standing square on four legs, all four legs visible, head level, mouth closed, exact side view from the left, long lens, flat even light, plain mid-grey background --ar 3:2 --style raw --stylize 50 --no grass, shadow, text
```
Repeat front, back and top. The top view shows how the pattern crosses the back.

## Accept a set only when
1. Front, side and back show the same person, clothes and hair.
2. Each hand has five fingers, and hands and feet are not hidden.
3. Head height divides the body height about the same way in each view.
4. Face and hair are free of strong shadow.

## Send with the pictures
The filled table, the prompts, the Midjourney version and job links, and age, height and body mass. The simulation needs the last three; a picture cannot supply them. Put the files in `lucidleangoose/art/npc/<name>/` with the names `front`, `left`, `back`, `face-front`, `face-left`, `hair-top` and so on.
