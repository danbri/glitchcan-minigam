"""Sentence sets for the tuning harness and tools/tune.py (one copy; tune.py imports this module).
IEEE 1969 Harvard sentences (IEEE Recommended Practice for Speech Quality Measurements, 1969), public test material.
Sets: train = lists 1-2 (20), heldout = list 3 (10, used to choose a checkpoint and to gate adoption),
heldout2 = lists 4-5 (20, only for the final decision). Method: the geckopeach skill, "Tuning".
"""

# IEEE 1969 Harvard sentences. Lists 1-2 train, list 3 held out.
TRAIN = [
    "The birch canoe slid on the smooth planks.", "Glue the sheet to the dark blue background.",
    "It's easy to tell the depth of a well.", "These days a chicken leg is a rare dish.",
    "Rice is often served in round bowls.", "The juice of lemons makes fine punch.",
    "The box was thrown beside the parked truck.", "The hogs were fed chopped corn and garbage.",
    "Four hours of steady work faced us.", "A large size in stockings is hard to sell.",
    "The boy was there when the sun rose.", "A rod is used to catch pink salmon.",
    "The source of the huge river is the clear spring.", "Kick the ball straight and follow through.",
    "Help the woman get back to her feet.", "A pot of tea helps to pass the evening.",
    "Smoky fires lack flame and heat.", "The soft cushion broke the man's fall.",
    "The salt breeze came across from the sea.", "The girl at the booth sold fifty bonds.",
]
HELDOUT = [
    "The small pup gnawed a hole in the sock.", "The fish twisted and turned on the bent hook.",
    "Press the pants and sew a button on the vest.", "The swan dive was far short of perfect.",
    "The beauty of the view stunned the young boy.", "Two blue fish swam in the tank.",
    "Her purse was full of useless trash.", "The colt reared and threw the tall rider.",
    "It snowed, rained, and hailed the same morning.", "Read verse out loud for pleasure.",
]

# Lists 4-5: a second held-out set, never used while tuning or choosing between runs' checkpoints
# (--eval --sets heldout2). Added 2026-12-15 because 10 held-out sentences gave a paired SE of about 0.09 WER.
HELDOUT2 = [
    "A king ruled the state in the early days.", "The ship was torn apart on the sharp reef.",
    "Sickness kept him home the third week.", "The wide road shimmered in the hot sun.",
    "The lazy cow lay in the cool grass.", "Lift the square stone over the fence.",
    "The rope will bind the seven books at once.", "Hop over the fence and plunge in.",
    "The friendly gang left the drug store.", "Mesh wire keeps chicks inside.",
    "The frosty air passed through the coat.", "The crooked maze failed to fool the mouse.",
    "Adding fast leaves us in a tight spot.", "The show was a flop from the very start.",
    "A saw is a tool used for making boards.", "The wagon moved on well oiled wheels.",
    "March the soldiers past the next hill.", "A cup of sugar makes sweet fudge.",
    "Place a rosebush near the porch steps.", "Both lost their lives in the raging storm.",
]

SETS = {'train': TRAIN, 'heldout': HELDOUT, 'heldout2': HELDOUT2}


def resolve(spec):
    """A set name ('train', 'heldout', 'heldout2', or 'harvard-<name>') or a list of sentences."""
    if isinstance(spec, list):
        return list(spec)
    name = spec[len('harvard-'):] if spec.startswith('harvard-') else spec
    if name not in SETS:
        raise ValueError(f'unknown sentence set {spec!r}: {sorted(SETS)} or a list')
    return list(SETS[name])
