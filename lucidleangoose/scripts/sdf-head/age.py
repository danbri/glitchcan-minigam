"""The analytic head at 33, from the fitted head: python3 scripts/sdf-head/age.py <out.json>. Changes by hand, not yet a fit: a wider and lower jaw, brow and bridge that stand out, a flatter cheek, soft folds."""
import json, sys
d=json.load(open('public/characters/ana-head.json')); P={p['n']:p for p in d['shapes']}
def add(n,**k):
    v=P[n]['v']
    for i,x in k.items(): v[int(i[1:])]+=x
# a grown face: wider and lower jaw, chin of full height, brow and bridge that stand out, cheek bone over a flatter cheek
add('jaw',_1=-1,_2=4,_4=-3.5,_5=1.5,_6=3.5,_7=.6); add('chin',_0=2,_1=-4.5,_4=2.5,_5=1.5)
add('lower lip',_1=-1.6,_0=.8,_4=.5); add('upper lip',_0=.6,_4=.6); add('cheek',_3=-2,_5=-2.6,_2=-.5); add('cheek bone',_0=1.6,_2=1.2,_4=1)
add('brow',_0=2.2,_1=-1.6); add('glabella',_0=2.2,_1=-1); add('nose bridge',_0=1.5); add('nose tip',_1=-1.8,_4=.8)
B=d['bumps']; hill=lambda v,a:B.append({'s':'pair','v':v,'a':a})
hill([21,-55,26,14,15,4.6,0.62,0,0],-1.05) # fold from the wing of the nose to the corner of the mouth
hill([15,-50,37,12,13,8,0.5,0,0],.8)      # the cheek above it
hill([16,-20,23,8,4.6,12,0,0,0],-.7)      # hollow under the inner eye
hill([-2,-66,47,16,14,9,0,0,0],-1.5)       # flat of the cheek
hill([8,-93,24,10,8,7,0,0,0],-.7)          # beside the chin
json.dump(d,open(sys.argv[1], 'w'))
