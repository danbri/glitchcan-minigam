"""Text sets of the melody work. M = choice set (texts-m.json), M2 = sealed set, used one time after the choice (texts-m2.json).   python3 mktexts.py
y: yes/no questions, w: questions with a question word, s: statements, l: lists, c: commas and long sentences."""
import json, os, re, glob
H = os.path.dirname(os.path.abspath(__file__))
M = dict(
y='''Is there any milk left?
Did the parcel come this morning?
Are you going to the market on Saturday?
Do you know the way to the station?
Has anybody seen my umbrella?
Can we eat outside tonight?
Was the garden wall painted green?
Will your brother meet us at the airport?
Could you open the window a little?
Is it raining?
Have they found a new teacher?
Does the bus stop near the hospital?
Shall I bring some bread and cheese?
Were the lights still on when you left?
Do you think it will snow before the weekend?
Would anyone mind if I closed the curtains?
Is that your dog on the lawn?
Did you remember to water the plants?
Are the shops open on Monday?
Should we wait for Margaret?''',
w='''Where did you put the keys?
Who left the gate open?
How long does the journey take?
When will the kitchen be finished?
What are you reading?
Which road goes to the harbour?
Why did they sell the old piano?
How many people came to the concert?
What happened to the blue bicycle?
Whose coat is hanging in the hall?''',
s='''There is some milk in the fridge.
The parcel came early this morning.
We are going to the market on Saturday.
The station is behind the old church.
Nobody has seen the umbrella.
They painted the garden wall green.
The bus stops near the hospital.
It rained for most of the night.
The new teacher starts on Monday.
She left the keys on the kitchen table.''',
l='''We need apples, onions, butter and rice.
Red, green, yellow and blue.
He packed a map, a torch, two blankets and some rope.
The shop sells pens, paper, stamps and string.''',
c='''When the rain stopped, we walked down to the river.
If you see Peter, tell him the meeting has moved.
The house on the corner, which used to be a bakery, is for sale again.
She opened the letter, read it twice, and put it back in the drawer without a word.
Although the road was steep and the bags were heavy, nobody asked for a rest until we reached the top.
The ferry leaves at noon, but the last train back to the city goes at half past nine in the evening.''')
M2 = dict(
y='''Is the water warm enough to swim?
Did somebody lock the back door?
Are your parents still living in Boston?
Do these shoes look too big?
Has the doctor called yet?
Can you carry this box upstairs?
Will there be music at the party?
Would you rather go by train?
Was the film any good?
Have you finished your soup?
Does he always talk so fast?
Could we borrow your ladder tomorrow?''',
w='''What did the captain say?
Where can I buy a ticket?
Why is the baby crying?
How do you spell your name?
Who taught you to dance?
When does the library close?''',
s='''The water is warm enough to swim.
Somebody locked the back door.
My parents live in a small town.
The captain said nothing at all.
He finished his soup and went home.
The library closes at six.''',
l='''They grow beans, carrots, peas and corn.
Bring a pencil, a ruler and a clean sheet of paper.''',
c='''After lunch, the children slept under the trees.
The bridge was closed, so we took the longer road through the hills and came home after dark.''')
if __name__ == '__main__':
    used = set()
    for p in glob.glob(H + '/../*/texts-*.json'):
        for v in json.load(open(p)).values(): used.add(re.sub('[^a-z ]', '', (v if isinstance(v, str) else v['text']).lower()))
    for n, S in (('m', M), ('m2', M2)):
        o = {f'{k}{i:02d}': t for k, v in S.items() for i, t in enumerate(v.split('\n'), 1)}
        print(n, {k: len(v.split('\n')) for k, v in S.items()}, 'also in an older set:', [t for t in o.values() if re.sub('[^a-z ]', '', t.lower()) in used])
        json.dump(o, open(f'{H}/texts-{n}.json', 'w'), indent=0)
